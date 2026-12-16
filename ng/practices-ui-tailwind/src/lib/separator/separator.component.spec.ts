import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiSeparatorComponent, PuiSeparatorOrientation } from './separator.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

describe('PuiSeparatorComponent', () => {
    it('renders role="none" when decorative and role="separator" + aria-orientation when semantic', async () => {
        @Component({
            imports: [PuiSeparatorComponent],
            template: `<pui-separator [orientation]="orientation()" [decorative]="decorative()" />`,
        })
        class HostComponent {
            readonly orientation = signal<PuiSeparatorOrientation>('horizontal');
            readonly decorative = signal(true);
        }

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const el = fixture.nativeElement.querySelector('pui-separator') as HTMLElement;
        expect(el.classList.contains('pui-separator')).toBe(true);
        expect(el.getAttribute('data-orientation')).toBe('horizontal');
        expect(el.getAttribute('role')).toBe('none');
        expect(el.getAttribute('aria-orientation')).toBeNull();

        fixture.componentInstance.orientation.set('vertical');
        fixture.componentInstance.decorative.set(false);
        await fixture.whenStable();

        expect(el.getAttribute('data-orientation')).toBe('vertical');
        expect(el.getAttribute('role')).toBe('separator');
        expect(el.getAttribute('aria-orientation')).toBe('vertical');
    });
});
