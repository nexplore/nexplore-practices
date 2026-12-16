import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { command, PuiClickCommandDirective } from '@nexplore/practices-ng-commands';
import { PuiButtonSpinnerComponent } from './button-spinner.component';
import { PuiButtonDirective, Variant } from './button.directive';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

describe('PuiButtonDirective', () => {
    describe('styling and disabled state', () => {
        @Component({
            imports: [PuiButtonDirective],
            template: `<button puiButton class="custom" [variant]="variant()" size="small" [disabled]="disabled()">
                    Button
                </button>
                <button puiButton disabled>Static disabled</button>
                <button puiButton type="submit">Submit</button>`,
        })
        class HostComponent {
            readonly variant = signal<Variant>('primary');
            readonly disabled = signal(false);
        }

        let fixture: ComponentFixture<HostComponent>;
        let buttons: HTMLButtonElement[];

        beforeEach(async () => {
            fixture = TestBed.createComponent(HostComponent);
            await fixture.whenStable();
            buttons = Array.from(fixture.nativeElement.querySelectorAll('button'));
        });

        it('applies stable pui-button host class and data-variant/data-size attributes without clobbering consumer classes', async () => {
            expect(buttons[0].classList).toContain('custom');
            expect(buttons[0].classList).toContain('pui-button');
            expect(buttons[0].getAttribute('data-variant')).toBe('primary');
            expect(buttons[0].getAttribute('data-size')).toBe('small');

            fixture.componentInstance.variant.set('danger');
            await fixture.whenStable();

            expect(buttons[0].classList).toContain('custom');
            expect(buttons[0].classList).toContain('pui-button');
            expect(buttons[0].getAttribute('data-variant')).toBe('danger');
        });

        it('defaults the type to button and keeps an explicit type', () => {
            expect(buttons[0].type).toBe('button');
            expect(buttons[2].type).toBe('submit');
        });

        it('applies the disabled attribute, also for the static attribute', async () => {
            expect(buttons[0].hasAttribute('disabled')).toBe(false);
            expect(buttons[1].hasAttribute('disabled')).toBe(true);

            fixture.componentInstance.disabled.set(true);
            await fixture.whenStable();

            expect(buttons[0].hasAttribute('disabled')).toBe(true);
        });
    });

    describe('click commands', () => {
        @Component({
            imports: [PuiButtonDirective, PuiButtonSpinnerComponent, PuiClickCommandDirective],
            template: `<button id="command" puiButton [clickCommand]="command" [commandArgs]="args()">
                    <pui-button-spinner>Command</pui-button-spinner>
                </button>
                <span id="directive" role="button" [puiClickCommand]="command" [commandArgs]="args()">Directive</span>`,
        })
        class HostComponent {
            resolve: () => void = () => void 0;
            readonly handler = jest.fn(
                (_args: { value: number }) => new Promise<void>((resolve) => (this.resolve = resolve))
            );
            readonly command = command.action((args: { value: number }) => this.handler(args));
            readonly args = signal({ value: 1 });
        }

        let fixture: ComponentFixture<HostComponent>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(HostComponent);
            await fixture.whenStable();
        });

        it('triggers the command with the bound args and marks the button busy while running', async () => {
            const button = fixture.nativeElement.querySelector('#command') as HTMLButtonElement;
            fixture.componentInstance.args.set({ value: 42 });
            await fixture.whenStable();

            button.click();
            await fixture.whenStable();

            expect(fixture.componentInstance.handler).toHaveBeenCalledWith({ value: 42 });
            expect(button.getAttribute('aria-disabled')).toBe('true');
            expect(button.getAttribute('aria-busy')).toBe('true');
            expect(button.textContent?.trim()).toBe('Command');
            expect(button.querySelector('pui-icon[data-icon="spinner"]')).not.toBeNull();

            fixture.componentInstance.resolve();
            await new Promise((resolve) => setTimeout(resolve));
            await fixture.whenStable();

            expect(button.hasAttribute('aria-disabled')).toBe(false);
            expect(button.hasAttribute('aria-busy')).toBe(false);
            expect(button.querySelector('pui-icon[data-icon="spinner"]')).toBeNull();
        });

        it('triggers the command assigned via [puiClickCommand] on a plain element', async () => {
            const element = fixture.nativeElement.querySelector('#directive') as HTMLElement;

            element.click();
            await fixture.whenStable();

            expect(fixture.componentInstance.handler).toHaveBeenCalledWith({ value: 1 });
        });
    });
});
