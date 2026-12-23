import { DecimalPipe } from '@angular/common';
import { Component } from '@angular/core';
import { fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import type { IQueryParamsWithFilter } from '@nexplore/practices-ui';
import { providePractices } from '@nexplore/practices-ui';
import { NgSelectComponent, NgSelectModule } from '@ng-select/ng-select';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PuibeReadonlyDirective } from '../common/readonly.directive';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeFormFieldComponent } from '../form-field/form-field.component';
import { PuibeLabelDirective } from '../form-field/label.directive';
import { SelectViewSource } from './select-view-source';
import { PuibeSelectViewSourceDirective } from './select-view-source.directive';
import { PuibeSelectDirective } from './select.directive';

interface Item {
    id: number;
    name: string;
}

const items: Item[] = [
    { id: 1, name: 'Pizza' },
    { id: 2, name: 'Hamburger' },
    { id: 3, name: 'Raclette' },
];

@Component({
    imports: [
        ReactiveFormsModule,
        NgSelectModule,
        PuibeFormFieldComponent,
        PuibeLabelDirective,
        PuibeSelectDirective,
        PuibeSelectViewSourceDirective,
        PuibeReadonlyDirective,
    ],
    template: `
        <puibe-form-field [formGroup]="formGroup" [puibeReadonly]="readonly">
            <label puibeLabel>Food</label>
            <ng-select
                puibeInput
                [puibeSelectViewSource]="itemSource"
                bindLabel="name"
                bindValue="id"
                formControlName="value"
            ></ng-select>
        </puibe-form-field>
    `,
})
class HostComponent {
    public readonly = true;
    public itemSource = new SelectViewSource<Item>(null, () => of({ data: items, total: items.length }));
    public formGroup = new FormGroup({ value: new FormControl<number | null>(1) });
}

@Component({
    imports: [
        ReactiveFormsModule,
        NgSelectModule,
        PuibeFormFieldComponent,
        PuibeLabelDirective,
        PuibeSelectDirective,
        PuibeSelectViewSourceDirective,
        PuiReadonlyDirective,
    ],
    template: `
        <puibe-form-field [formGroup]="formGroup" [puiReadonly]="true">
            <label puibeLabel>Food</label>
            <ng-select
                puibeInput
                [puibeSelectViewSource]="itemSource"
                bindLabel="name"
                bindValue="id"
                formControlName="value"
            ></ng-select>
        </puibe-form-field>
    `,
})
class PuiReadonlyHostComponent {
    public itemSource = new SelectViewSource<Item>(null, () => of({ data: items, total: items.length }));
    public formGroup = new FormGroup({ value: new FormControl<number | null>(1) });
}

describe('PuibeSelectViewSourceDirective', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideTranslateService(), provideNoopAnimations(), providePractices()],
        });
    });

    it('shows the label of the selected item in readonly mode once the items are loaded', async () => {
        const fixture = TestBed.createComponent(HostComponent);

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const readonlyValue = fixture.nativeElement.querySelector('puibe-readonly-label-value') as HTMLElement;
        expect(readonlyValue.textContent).toContain('Pizza');
    });

    it('shows the label of the selected item with puiReadonly once the items are loaded', async () => {
        const fixture = TestBed.createComponent(PuiReadonlyHostComponent);

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const readonlyValue = fixture.nativeElement.querySelector('puibe-readonly-label-value') as HTMLElement;
        expect(readonlyValue.textContent).toContain('Pizza');
    });

    it('shows the label of the selected item in the editable select once the items are loaded', async () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.componentInstance.readonly = false;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const selectedLabel = fixture.nativeElement.querySelector('ng-select .ng-value-label') as HTMLElement;
        expect(selectedLabel?.textContent).toContain('Pizza');
    });
});

@Component({
    standalone: true,
    imports: [NgSelectComponent, PuibeSelectDirective, PuibeSelectViewSourceDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<ng-select
        puibeInput
        [formControl]="control"
        [puibeSelectViewSource]="source"
        [multiple]="multiple"
        [closeOnSelect]="!multiple"
        [editableSearchTerm]="editableSearchTerm"
        [clearSearchOnAdd]="clearSearchOnAdd"
    ></ng-select>`,
})
class SearchHostComponent {
    public control = new FormControl<unknown>(null);
    public multiple = false;
    public editableSearchTerm = false;
    /** `undefined`: the default of ng-select (clears the search term on add if the dropdown closes on select). */
    public clearSearchOnAdd: boolean | undefined = undefined;
    public readonly loadedFilters: string[] = [];
    public readonly source = new SelectViewSource<Item>(
        { label: 'name', value: 'id' },
        (params: IQueryParamsWithFilter<Item>) => {
            const term = params.filter.name ?? '';
            this.loadedFilters.push(term);
            const data = items.filter((item) => item.name.includes(term));
            return of({ data, total: data.length });
        }
    );
}

describe('PuibeSelectViewSourceDirective search', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    });

    afterEach(() => document.querySelector('.cdk-overlay-container')?.remove());

    function setup(change?: (host: SearchHostComponent) => void) {
        const fixture = TestBed.createComponent(SearchHostComponent);
        change?.(fixture.componentInstance);
        fixture.detectChanges();
        tick(1000);
        const ngSelect = fixture.debugElement.children[0].componentInstance as NgSelectComponent;
        const search = (term: string) => {
            ngSelect.filter(term);
            fixture.detectChanges();
            tick(1000);
            fixture.detectChanges();
        };
        const lastFilter = () => fixture.componentInstance.loadedFilters.at(-1);
        return { fixture, ngSelect, search, lastFilter };
    }

    it('loads the list without a filter again when the dropdown is closed after a search', fakeAsync(() => {
        const { fixture, ngSelect, search, lastFilter } = setup();
        search('Piz');
        expect(lastFilter()).toBe('Piz');

        ngSelect.close();
        tick(1000);
        fixture.detectChanges();

        expect(lastFilter()).toBe('');
        expect(ngSelect.itemsList.filteredItems.map((item) => item.label)).toEqual(['Pizza', 'Hamburger', 'Raclette']);
        flush();
    }));

    it('loads the list without a filter again when an item found by a search is selected', fakeAsync(() => {
        const { fixture, ngSelect, search, lastFilter } = setup();
        search('Piz');

        ngSelect.select(ngSelect.itemsList.filteredItems[0]);
        tick(1000);
        fixture.detectChanges();

        expect(ngSelect.isOpen()).toBe(false);
        expect(fixture.componentInstance.control.value).toBe(1);
        expect(lastFilter()).toBe('');
        flush();
    }));

    it('loads the list without a filter again when ng-select clears the search on add, while the dropdown stays open', fakeAsync(() => {
        const { fixture, ngSelect, search, lastFilter } = setup((host) => {
            host.multiple = true;
            host.clearSearchOnAdd = true;
        });
        search('Piz');

        ngSelect.select(ngSelect.itemsList.filteredItems[0]);
        tick(1000);
        fixture.detectChanges();

        expect(ngSelect.isOpen()).toBe(true);
        expect(lastFilter()).toBe('');
        flush();
    }));

    it('keeps the filter when ng-select keeps the search term on add (multiple select that stays open)', fakeAsync(() => {
        const { fixture, ngSelect, search, lastFilter } = setup((host) => (host.multiple = true));
        search('Piz');

        ngSelect.select(ngSelect.itemsList.filteredItems[0]);
        tick(1000);
        fixture.detectChanges();

        expect(ngSelect.isOpen()).toBe(true);
        expect(lastFilter()).toBe('Piz');
        flush();
    }));

    it('does not load again when the dropdown is closed without a search', fakeAsync(() => {
        const { fixture, ngSelect } = setup();
        ngSelect.open();
        const loads = fixture.componentInstance.loadedFilters.length;

        ngSelect.close();
        tick(1000);

        expect(fixture.componentInstance.loadedFilters.length).toBe(loads);
        flush();
    }));

    it('keeps the filter with editableSearchTerm, since ng-select keeps the search term', fakeAsync(() => {
        const { ngSelect, search, lastFilter } = setup((host) => (host.editableSearchTerm = true));
        search('Piz');

        ngSelect.close();
        tick(1000);

        expect(lastFilter()).toBe('Piz');
        flush();
    }));
});
