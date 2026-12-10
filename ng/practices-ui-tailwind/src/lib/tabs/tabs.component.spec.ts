import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PuiTabsComponent, PuiTabSelectionItem } from './tabs.component';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const ITEMS: PuiTabSelectionItem[] = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
];

@Component({
    standalone: true,
    imports: [PuiTabsComponent],
    template: `<pui-tabs
        [items]="items"
        [selectedItemId]="selectedItemId()"
        (selectedItemChange)="changes.push($event)"
    />`,
})
class HostComponent {
    readonly items = ITEMS;
    readonly selectedItemId = signal('');
    readonly changes: string[] = [];
}

describe('PuiTabsComponent', () => {
    it('selects the first item initially and on click, and reflects the bound selection', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();

        const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
        expect(fixture.componentInstance.changes).toEqual(['a']);
        fixture.detectChanges();
        expect(buttons[0].classList).toContain('bg-surface-inverse-overlay');

        buttons[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.changes).toEqual(['a', 'b']);
        expect(buttons[1].classList).toContain('bg-surface-inverse-overlay');
        expect(buttons[0].classList).not.toContain('bg-surface-inverse-overlay');

        fixture.componentInstance.selectedItemId.set('a');
        fixture.detectChanges();
        expect(buttons[0].classList).toContain('bg-surface-inverse-overlay');
        expect(buttons[1].classList).not.toContain('bg-surface-inverse-overlay');
    });
});
