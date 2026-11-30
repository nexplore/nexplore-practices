import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { command } from '@nexplore/practices-ng-commands';
import { LegacyCommand } from '@nexplore/practices-ui';
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { Subject } from 'rxjs';
import { PuiClickCommandDirective } from '../command/click-command.directive';
import { PuiButtonDirective, Variant } from './button.directive';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

/** Waits for pending timers (the button applies the disabled attribute in a timeout) and promises */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 10));

describe('PuiButtonDirective', () => {
    describe('styling and disabled state', () => {
        @Component({
            standalone: true,
            imports: [PuiButtonDirective],
            template: `<button puiButton [variant]="variant()" size="small" [disabled]="disabled()">Button</button>
                <button puiButton disabled>Static disabled</button>`,
        })
        class HostComponent {
            readonly variant = signal<Variant>('primary');
            readonly disabled = signal(false);
        }

        let fixture: ComponentFixture<HostComponent>;
        let buttons: HTMLButtonElement[];

        beforeEach(() => {
            fixture = TestBed.createComponent(HostComponent);
            fixture.detectChanges();
            buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
        });

        it('applies variant and size classes and adds the classes of a changed variant', () => {
            expect(buttons[0].classList).toContain('bg-bgbutton-primary');
            expect(buttons[0].classList).toContain('h-button-size-sm');

            fixture.componentInstance.variant.set('danger');
            fixture.detectChanges();

            expect(buttons[0].classList).toContain('text-red');
        });

        it('defaults the type to button', () => {
            expect(buttons[0].type).toBe('button');
        });

        it('applies the disabled attribute, also for the static attribute', async () => {
            await flush();
            expect(buttons[0].hasAttribute('disabled')).toBe(false);
            expect(buttons[1].hasAttribute('disabled')).toBe(true);

            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            await flush();

            expect(buttons[0].hasAttribute('disabled')).toBe(true);
        });
    });

    describe('click commands', () => {
        @Component({
            standalone: true,
            imports: [PuiButtonDirective, PuiClickCommandDirective],
            template: `<button id="legacy" puiButton [clickCommand]="legacyCommand" [commandArgs]="args()">
                    Legacy
                </button>
                <button id="modern" puiButton [clickCommand]="modernCommand" [commandArgs]="args()">Modern</button>
                <span id="directive" role="button" [puiClickCommand]="legacyCommand" [commandArgs]="args()"
                    >Directive</span
                >`,
        })
        class HostComponent {
            readonly legacyHandler = jest.fn((_args: { value: number }) => this.legacyResult);
            readonly modernHandler = jest.fn((_args: { value: number }) => Promise.resolve());
            legacyResult = new Subject<void>();

            readonly legacyCommand = LegacyCommand.create((args: { value: number }) => this.legacyHandler(args));
            readonly modernCommand = command.action((args: { value: number }) => this.modernHandler(args));
            readonly args = signal({ value: 1 });
        }

        let fixture: ComponentFixture<HostComponent>;

        beforeEach(() => {
            fixture = TestBed.createComponent(HostComponent);
            fixture.detectChanges();
        });

        it('triggers a legacy command with the bound args and marks the button busy', async () => {
            const button = fixture.nativeElement.querySelector('#legacy') as HTMLButtonElement;
            fixture.componentInstance.args.set({ value: 42 });
            fixture.detectChanges();
            await flush();

            button.click();
            fixture.detectChanges();
            await flush();

            expect(fixture.componentInstance.legacyHandler).toHaveBeenCalledWith({ value: 42 });
            expect(button.hasAttribute('aria-disabled')).toBe(true);
            expect(button.hasAttribute('disabled')).toBe(true);

            fixture.componentInstance.legacyResult.next();
            fixture.componentInstance.legacyResult.complete();
            fixture.detectChanges();
            await flush();

            expect(button.hasAttribute('aria-disabled')).toBe(false);
            expect(button.hasAttribute('disabled')).toBe(false);
        });

        it('triggers a modern command with the bound args', async () => {
            const button = fixture.nativeElement.querySelector('#modern') as HTMLButtonElement;

            button.click();
            fixture.detectChanges();
            await flush();

            expect(fixture.componentInstance.modernHandler).toHaveBeenCalledWith({ value: 1 });
        });

        it('triggers the command assigned via [puiClickCommand]', async () => {
            const element = fixture.nativeElement.querySelector('#directive') as HTMLElement;

            element.click();
            fixture.detectChanges();
            await flush();

            expect(fixture.componentInstance.legacyHandler).toHaveBeenCalledWith({ value: 1 });
        });
    });
});
