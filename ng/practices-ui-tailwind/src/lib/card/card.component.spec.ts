import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PUI_CARD, PuiCardVariant } from './card.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

describe('PuiCardComponent', () => {
    it('renders semantic card regions via directives and exposes data-variant on host', async () => {
        @Component({
            imports: [PUI_CARD],
            template: `
                <pui-card [variant]="variant()" class="max-w-md">
                    <header puiCardHeader>
                        <h3 puiCardTitle>Title</h3>
                        <p puiCardDescription>Description</p>
                        <button puiCardAction type="button">Edit</button>
                    </header>
                    <div puiCardContent>Content</div>
                    <footer puiCardFooter>Footer</footer>
                </pui-card>
            `,
        })
        class HostComponent {
            readonly variant = signal<PuiCardVariant>('default');
        }

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const card = fixture.nativeElement.querySelector('pui-card') as HTMLElement;
        expect(card.classList.contains('pui-card')).toBe(true);
        expect(card.classList.contains('max-w-md')).toBe(true);
        expect(card.getAttribute('data-variant')).toBe('default');
        expect(card.querySelector('.pui-card-header')).not.toBeNull();
        expect(card.querySelector('.pui-card-title')?.textContent).toBe('Title');
        expect(card.querySelector('.pui-card-description')?.textContent).toBe('Description');
        expect(card.querySelector('.pui-card-action')?.textContent).toBe('Edit');
        expect(card.querySelector('.pui-card-content')?.textContent).toBe('Content');
        expect(card.querySelector('.pui-card-footer')?.textContent).toBe('Footer');

        fixture.componentInstance.variant.set('subtle');
        await fixture.whenStable();
        expect(card.getAttribute('data-variant')).toBe('subtle');
    });
});
