import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { PuiTabsComponent, PuiTabsOrientation, PuiTabSelectionItem } from './tabs.component';

setupZonelessTestEnv();

const ITEMS: PuiTabSelectionItem[] = [
    { id: 'a', label: 'Overview', controls: 'panel-a' },
    { id: 'b', label: 'Disabled', disabled: true },
    { id: 'c', label: 'Settings', controls: 'panel-c' },
];

@Component({
    imports: [PuiTabsComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <pui-tabs
            ariaLabel="Sections"
            [items]="items"
            [orientation]="orientation()"
            [selectedItemId]="selectedItemId()"
            (selectedItemChange)="changes.push($event)"
        />
    `,
})
class HostComponent {
    readonly items = ITEMS;
    readonly selectedItemId = signal('');
    readonly orientation = signal<PuiTabsOrientation>('horizontal');
    readonly changes: string[] = [];
}

describe('PuiTabsComponent', () => {
    it('recovers from changed items and emits only when the selection changes', async () => {
        const fixture = TestBed.createComponent(PuiTabsComponent);
        const changes: string[] = [];
        fixture.componentInstance.selectedItemId.subscribe((id) => changes.push(id));
        fixture.componentRef.setInput('items', ITEMS);
        await fixture.whenStable();
        fixture.nativeElement.querySelector('[role="tab"]').click();
        fixture.componentRef.setInput('items', ITEMS.slice(1));
        await fixture.whenStable();
        expect(changes).toEqual(['a', 'c']);
        expect(fixture.nativeElement.querySelector('[tabindex="0"]').textContent.trim()).toBe('Settings');
    });

    it('renders WAI-ARIA tablist roles, roving tabindex, and updates on click and bound selection', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const tablist = fixture.nativeElement.querySelector('[role="tablist"]') as HTMLElement;
        expect(tablist).not.toBeNull();
        expect(tablist.getAttribute('aria-label')).toBe('Sections');
        expect(tablist.getAttribute('aria-orientation')).toBe('horizontal');

        const tabs: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        expect(tabs).toHaveLength(3);
        expect(fixture.componentInstance.changes).toEqual(['a']);

        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(tabs[0].getAttribute('aria-controls')).toBe('panel-a');
        expect(tabs[0].getAttribute('data-state')).toBe('active');
        expect(tabs[0].tabIndex).toBe(0);
        expect(tabs[2].getAttribute('aria-selected')).toBe('false');
        expect(tabs[2].tabIndex).toBe(-1);

        // Disabled tab ignores click
        tabs[1].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.changes).toEqual(['a']);

        // Clicking third tab selects it
        tabs[2].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.changes).toEqual(['a', 'c']);
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');
        expect(tabs[2].getAttribute('data-state')).toBe('active');
        expect(tabs[2].tabIndex).toBe(0);
        expect(tabs[0].getAttribute('aria-selected')).toBe('false');
        expect(tabs[0].tabIndex).toBe(-1);

        // Bound selection updates active tab
        fixture.componentInstance.selectedItemId.set('a');
        await fixture.whenStable();
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(tabs[2].getAttribute('aria-selected')).toBe('false');
    });

    it('supports keyboard navigation (ArrowRight/Left, Home/End) and skips disabled tabs', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const tablist = fixture.nativeElement.querySelector('[role="tablist"]') as HTMLElement;
        const tabs: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));

        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        await fixture.whenStable();
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');

        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        await fixture.whenStable();
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');

        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        await fixture.whenStable();
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    });

    it('uses ArrowDown/ArrowUp when orientation is vertical', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(HostComponent);
        fixture.componentInstance.orientation.set('vertical');
        await fixture.whenStable();

        const tablist = fixture.nativeElement.querySelector('[role="tablist"]') as HTMLElement;
        const tabs: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
        expect(tablist.getAttribute('aria-orientation')).toBe('vertical');

        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await fixture.whenStable();
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    });
});
