import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiBadgeComponent, PuiBadgeSize, PuiBadgeVariant } from './badge.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

describe('PuiBadgeComponent', () => {
    it('applies static pui-badge host class and data-variant/data-size attributes while preserving consumer classes', async () => {
        @Component({
            imports: [PuiBadgeComponent],
            template: `<pui-badge class="custom-badge" [variant]="variant()" [size]="size()">Active</pui-badge>`,
        })
        class HostComponent {
            readonly variant = signal<PuiBadgeVariant>('default');
            readonly size = signal<PuiBadgeSize>('default');
        }

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const el = fixture.nativeElement.querySelector('pui-badge') as HTMLElement;
        expect(el.classList.contains('pui-badge')).toBe(true);
        expect(el.classList.contains('custom-badge')).toBe(true);
        expect(el.getAttribute('data-variant')).toBe('default');
        expect(el.getAttribute('data-size')).toBe('default');
        expect(el.textContent?.trim()).toBe('Active');

        fixture.componentInstance.variant.set('destructive');
        fixture.componentInstance.size.set('sm');
        await fixture.whenStable();

        expect(el.getAttribute('data-variant')).toBe('destructive');
        expect(el.getAttribute('data-size')).toBe('sm');
    });
});
