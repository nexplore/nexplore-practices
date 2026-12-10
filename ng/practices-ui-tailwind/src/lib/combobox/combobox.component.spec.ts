import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it, jest } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField } from '@angular/forms/signals';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { SelectViewSource } from '../select/select-view-source';
import { PuiComboboxOptionDirective } from './combobox-option.directive';
import { PuiComboboxComponent } from './combobox.component';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

// jsdom has no layout: the listbox scrolls the active option into view
Element.prototype.scrollIntoView = () => undefined;

interface Food {
    id: number;
    name: string;
    category: string;
}

const FOODS: Food[] = [
    { id: 1, name: 'Pizza', category: 'Fast Food' },
    { id: 2, name: 'Raclette', category: 'Swiss' },
    { id: 3, name: 'Fondue', category: 'Swiss' },
];

@Component({
    standalone: true,
    imports: [PuiComboboxComponent, PuiComboboxOptionDirective, FormField],
    template: `<pui-combobox
        [formField]="foodForm.food"
        [items]="items()"
        [puiSelectViewSource]="viewSource()"
        bindLabel="name"
        bindValue="id"
        [multiple]="multiple()"
        [searchable]="searchable()"
        [groupBy]="groupBy()"
        [(expanded)]="expanded"
    >
        @if (customOption()) {
            <ng-template puiComboboxOption let-food let-selected="selected">
                <span class="custom">{{ food.name }} ({{ food.category }}){{ selected ? ' ✓' : '' }}</span>
            </ng-template>
        }
    </pui-combobox>`,
})
class HostComponent {
    readonly locked = signal(false);
    readonly model = signal<{ food: number | number[] | null }>({ food: null });
    readonly foodForm = form(this.model, (path) => {
        disabled(path.food, () => this.locked());
    });
    readonly items = signal<Food[] | null>(FOODS);
    readonly viewSource = signal<SelectViewSource<Food> | null>(null);
    readonly multiple = signal(false);
    readonly searchable = signal<boolean | undefined>(undefined);
    readonly groupBy = signal<string | undefined>(undefined);
    readonly customOption = signal(false);
    readonly expanded = signal(false);
}

function setup(configure?: (host: HostComponent) => void) {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(HostComponent);
    configure?.(fixture.componentInstance);
    fixture.detectChanges();
    return fixture;
}

function open(fixture: ComponentFixture<HostComponent>) {
    fixture.componentInstance.expanded.set(true);
    fixture.detectChanges();
    // The popup content is created while the overlay is attached
    fixture.detectChanges();
}

const options = () => Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
const optionLabels = () => options().map((option) => option.textContent?.trim());
const input = (fixture: ComponentFixture<HostComponent>) =>
    fixture.nativeElement.querySelector('input[role="combobox"]') as HTMLInputElement;

function type(fixture: ComponentFixture<HostComponent>, text: string) {
    const element = input(fixture);
    element.value = text;
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();
}

describe('PuiComboboxComponent', () => {
    it('shows the label of the selected value and selects an option on click', () => {
        const fixture = setup((host) => host.model.set({ food: 2 }));
        expect(input(fixture).value).toBe('Raclette');

        open(fixture);
        expect(optionLabels()).toEqual(['Pizza', 'Raclette', 'Fondue']);
        expect(options()[1].getAttribute('aria-selected')).toBe('true');

        options()[2].click();
        fixture.detectChanges();

        expect(fixture.componentInstance.model().food).toBe(3);
        expect(fixture.componentInstance.expanded()).toBe(false);
        expect(input(fixture).value).toBe('Fondue');
    });

    it('filters the items by the search text', () => {
        const fixture = setup();
        open(fixture);

        type(fixture, 'ra');

        expect(optionLabels()).toEqual(['Raclette']);
    });

    it('selects several items, shows them as removable chips and keeps the popup open', () => {
        const fixture = setup((host) => host.multiple.set(true));
        open(fixture);

        options()[0].click();
        fixture.detectChanges();
        options()[2].click();
        fixture.detectChanges();

        expect(fixture.componentInstance.model().food).toEqual([1, 3]);
        expect(fixture.componentInstance.expanded()).toBe(true);
        const removeButtons = fixture.nativeElement.querySelectorAll('button[aria-label]');
        expect(removeButtons.length).toBe(2);

        (removeButtons[0] as HTMLButtonElement).click();
        fixture.detectChanges();
        expect(fixture.componentInstance.model().food).toEqual([3]);
    });

    it('keeps selected values that are not among the shown options', () => {
        const fixture = setup((host) => {
            host.multiple.set(true);
            host.model.set({ food: [1, 99] });
        });
        open(fixture);
        TestBed.flushEffects();
        fixture.detectChanges();

        options()[1].click();
        fixture.detectChanges();

        expect(fixture.componentInstance.model().food).toEqual([1, 99, 2]);
    });

    it('groups the options', () => {
        const fixture = setup((host) => host.groupBy.set('category'));
        open(fixture);

        const groups = Array.from(document.querySelectorAll('[role="group"]'));
        expect(groups.map((group) => group.querySelector('.pui-combobox-group-label')?.textContent?.trim())).toEqual([
            'Fast Food',
            'Swiss',
        ]);
        expect(groups[1].querySelectorAll('[role="option"]').length).toBe(2);
    });

    it('renders a custom option template', () => {
        const fixture = setup((host) => {
            host.customOption.set(true);
            host.model.set({ food: 1 });
        });
        open(fixture);

        expect(document.querySelector('.custom')?.textContent).toBe('Pizza (Fast Food) ✓');
    });

    it('is not editable if it is not searchable', () => {
        const fixture = setup((host) => {
            host.searchable.set(false);
            host.model.set({ food: 1 });
        });

        expect(input(fixture)).toBeNull();
        const trigger = fixture.nativeElement.querySelector('[role="combobox"]') as HTMLElement;
        expect(trigger.textContent?.trim()).toBe('Pizza');
    });

    it('loads the items from a view source and searches on the server', async () => {
        const loadFn = jest.fn((params: { filter: Partial<Food> }) => {
            const term = params.filter?.name ?? '';
            const data = FOODS.filter((food) => food.name.toLowerCase().includes(String(term).toLowerCase()));
            return of({ data, total: data.length });
        });
        const viewSource = new SelectViewSource<Food>({ label: 'name', value: 'id' }, loadFn as never);
        const filterSpy = jest.spyOn(viewSource, 'filter');
        const fixture = setup((host) => {
            host.items.set(null);
            host.viewSource.set(viewSource);
        });
        await fixture.whenStable();
        fixture.detectChanges();
        open(fixture);
        expect(optionLabels()).toEqual(['Pizza', 'Raclette', 'Fondue']);

        type(fixture, 'fon');
        await new Promise((resolve) => setTimeout(resolve, 300));
        fixture.detectChanges();
        fixture.detectChanges();

        expect(filterSpy).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'fon' }));
        // The view source loads asynchronously
        for (let i = 0; i < 40 && optionLabels().length !== 1; i++) {
            await new Promise((resolve) => setTimeout(resolve, 50));
            fixture.detectChanges();
        }
        expect(optionLabels()).toEqual(['Fondue']);
    });

    it('marks the field as touched when the focus leaves the combobox', () => {
        const fixture = setup();
        expect(fixture.componentInstance.foodForm.food().touched()).toBe(false);

        input(fixture).dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));

        expect(fixture.componentInstance.foodForm.food().touched()).toBe(true);
    });

    it('propagates the disabled state of the field', () => {
        const fixture = setup((host) => host.locked.set(true));

        expect(input(fixture).getAttribute('aria-disabled')).toBe('true');
    });
});
