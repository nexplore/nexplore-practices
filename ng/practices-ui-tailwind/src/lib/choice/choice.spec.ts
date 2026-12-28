import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, disabled } from '@angular/forms/signals';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiSegmentedControlComponent } from '../segmented-control/segmented-control';
import { PuiToggleGroupComponent } from '../toggle-group/toggle-group';
import { PuiSelectableListComponent } from '../selectable-list/selectable-list';

setupZonelessTestEnv();

@Component({
    imports: [FormField, PuiSegmentedControlComponent, PuiToggleGroupComponent, PuiSelectableListComponent],
    template: `
        <ng-template #row let-option let-selected="selected"
            ><strong>{{ option.label }}:{{ selected }}</strong></ng-template
        >
        <pui-segmented-control label="View" [options]="options" [formField]="fields.view" />
        <pui-toggle-group label="Filters" [options]="options" [formField]="fields.filters" />
        <pui-selectable-list
            label="Folders"
            [optionTemplate]="row"
            [filterable]="true"
            [bulk]="true"
            [options]="options"
            [formField]="fields.folders"
            ><span slot="empty">Nothing here</span></pui-selectable-list
        >
    `,
})
class Host {
    readonly options = [
        { id: 'open', label: 'Open' },
        { id: 'closed', label: 'Closed' },
        { id: 'locked', label: 'Locked', disabled: true },
    ];
    readonly locked = signal(false);
    readonly data = signal({ view: 'open', filters: ['open'], folders: ['closed', 'locked', 'remote'] });
    readonly fields = form(this.data, (path) => disabled(path, this.locked));
}

it('reviews all loaded selections and restores the filter without changing field values', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const search = root.querySelector<HTMLInputElement>('input[type=search]');
    const review = root.querySelector<HTMLButtonElement>('pui-selectable-list button');
    if (!search || !review) throw new Error('Missing list controls');
    search.value = 'absent';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Nothing here');
    review.click();
    fixture.detectChanges();
    expect(Array.from(root.querySelectorAll('strong'), (row) => row.textContent)).toEqual([
        'Closed:true',
        'Locked:true',
    ]);
    review.click();
    fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('input[type=search]')?.value).toBe('absent');
    expect(fixture.componentInstance.data().folders).toEqual(['closed', 'locked', 'remote']);
});

it('replaces the single choice, toggles independently and respects disabled fields', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const radios = root.querySelectorAll<HTMLInputElement>('input[type=radio]');
    const toggles = root.querySelectorAll('pui-toggle-group button');
    radios[1].click();
    toggles[1].dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(fixture.componentInstance.data().view).toBe('closed');
    expect(fixture.componentInstance.data().filters).toEqual(['open', 'closed']);
    expect(toggles[1].getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelectorAll('pui-toggle-group [aria-pressed="true"] [data-part="check"]')).toHaveLength(2);
    toggles[0].dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(fixture.componentInstance.data().filters).toEqual(['closed']);
    expect(toggles[0].getAttribute('aria-pressed')).toBe('false');
    expect(toggles[1].getAttribute('aria-pressed')).toBe('true');
    fixture.componentInstance.locked.set(true);
    fixture.detectChanges();
    expect(root.querySelectorAll('input:enabled,button:enabled')).toHaveLength(0);
});

it('limits bulk changes to filtered enabled options without losing off-page values', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const search = root.querySelector<HTMLInputElement>('input[type=search]');
    const all = root.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (!search || !all) throw new Error('Expected search and bulk selection controls');
    expect(all.indeterminate).toBe(true);
    search.value = 'open';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    all.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.data().folders).toEqual(['closed', 'locked', 'remote', 'open']);
    search.value = '';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    all.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.data().folders).toEqual(['locked', 'remote']);
});
