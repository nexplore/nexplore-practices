import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it } from '@jest/globals';
import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PUI_TABLE } from '../index';
import { TablePaginationState, TableSort } from '../core/table-state';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Person {
    id: number;
    name: string;
    age: number | null;
    city: string;
}

const PEOPLE: Person[] = [
    { id: 1, name: 'Mara', age: 34, city: 'Bern' },
    { id: 2, name: 'Jonas', age: 28, city: 'Zürich' },
    { id: 3, name: 'Alice', age: null, city: 'Basel' },
    { id: 4, name: 'Bruno', age: 51, city: 'Bern' },
];

async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    return fixture;
}

const all = (root: HTMLElement, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
const texts = (root: HTMLElement, selector: string) => all(root, selector).map((el) => el.textContent?.trim());
const columnTexts = (root: HTMLElement, column: string) => texts(root, `tbody td[data-column-id="${column}"]`);

function key(element: HTMLElement, key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event;
}

describe('pui-table', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('renders a semantic table from the columns, with item values and cell templates', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" caption="People">
                    <pui-column name="name" label="Name">
                        <b *puiCell="let person of people">{{ person.name.toUpperCase() }}</b>
                    </pui-column>
                    <pui-column name="city" label="City" align="end" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;

        const table = root.querySelector('table')!;
        expect(table.getAttribute('role')).toBeNull();
        expect(root.querySelector('caption')?.textContent?.trim()).toBe('People');
        expect(all(root, 'col')).toHaveLength(2);
        expect(texts(root, 'thead th')).toEqual(['Name', 'City']);
        expect(all(root, 'thead th').every((th) => th.getAttribute('scope') === 'col')).toBe(true);
        expect(columnTexts(root, 'name')).toEqual(['MARA', 'JONAS', 'ALICE', 'BRUNO']);
        expect(columnTexts(root, 'city')).toEqual(['Bern', 'Zürich', 'Basel', 'Bern']);
        expect(root.querySelector('td[data-column-id="city"]')?.getAttribute('data-align')).toBe('end');
        // Column definitions are not rendered into the DOM
        expect(root.querySelector('pui-column')).toBeNull();
    });

    it('sorts by a header button, sets aria-sort and binds the sort model', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" [(puiSorting)]="sort" multiSort>
                    <pui-column name="name" label="Name" sortable />
                    <pui-column name="age" label="Age" sortable />
                    <pui-column name="city" label="City" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly sort = signal<readonly TableSort[] | undefined>(undefined);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const [nameHeader, ageHeader, cityHeader] = all(root, 'thead th');

        expect(nameHeader.getAttribute('aria-sort')).toBe('none');
        expect(cityHeader.hasAttribute('aria-sort')).toBe(false);
        expect(cityHeader.querySelector('button')).toBeNull();

        nameHeader.querySelector('button')!.click();
        await fixture.whenStable();
        expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');
        expect(columnTexts(root, 'name')).toEqual(['Alice', 'Bruno', 'Jonas', 'Mara']);
        expect(fixture.componentInstance.sort()).toEqual([{ id: 'name', direction: 'asc' }]);

        nameHeader.querySelector('button')!.click();
        await fixture.whenStable();
        expect(nameHeader.getAttribute('aria-sort')).toBe('descending');

        // Shift adds a column to the sort (multiSort)
        ageHeader.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
        await fixture.whenStable();
        expect(fixture.componentInstance.sort()).toEqual([
            { id: 'name', direction: 'desc' },
            { id: 'age', direction: 'asc' },
        ]);
        expect(ageHeader.querySelector('.pui-header-cell__sort-priority')?.textContent?.trim()).toBe('2');

        // The model sets the sort
        fixture.componentInstance.sort.set([{ id: 'age', direction: 'desc' }]);
        await fixture.whenStable();
        expect(columnTexts(root, 'name')).toEqual(['Bruno', 'Mara', 'Jonas', 'Alice']);
        expect(nameHeader.getAttribute('aria-sort')).toBe('none');
    });

    it('selects rows with a checkbox column, select all, click and Space', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" puiSelection="multi" comparisonKey="id" [(selected)]="selected">
                    <pui-selection-column />
                    <pui-column name="name" label="Name" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly selected = signal<readonly Person[] | undefined>([{ ...PEOPLE[1] }]);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const table = root.querySelector('table')!;
        const rows = () => all(root, 'tbody tr');
        const selectAll = () => root.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;

        expect(table.getAttribute('role')).toBe('grid');
        expect(table.getAttribute('aria-multiselectable')).toBe('true');
        expect(rows().map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);
        expect(rows()[0].getAttribute('tabindex')).toBe('0');
        expect(root.querySelector('tbody td')?.getAttribute('role')).toBe('gridcell');
        expect(selectAll().indeterminate).toBe(true);

        // Click on a row toggles it
        rows()[0]
            .querySelector('td[data-column-id="name"]')!
            .dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()?.map((p) => p.id)).toEqual([2, 1]);

        // Space toggles the focused row
        const space = key(rows()[1], ' ');
        await fixture.whenStable();
        expect(space.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.selected()?.map((p) => p.id)).toEqual([1]);

        // Select all, then deselect all
        selectAll().click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()?.map((p) => p.id)).toEqual([1, 2, 3, 4]);
        expect(selectAll().checked).toBe(true);
        selectAll().click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([]);

        // ArrowDown moves the focus to the next row
        rows()[0].focus();
        key(rows()[0], 'ArrowDown');
        expect(document.activeElement).toBe(rows()[1]);
    });

    it('selects a single row in single mode', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" puiSelection="single" [(selected)]="selected">
                    <pui-column name="name" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly selected = signal<readonly Person[] | undefined>(undefined);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const rows = all(root, 'tbody tr');

        expect(root.querySelector('table')?.hasAttribute('aria-multiselectable')).toBe(false);
        key(rows[0], 'Enter');
        await fixture.whenStable();
        key(rows[2], 'Enter');
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([PEOPLE[2]]);
        expect(rows.map((row) => row.getAttribute('data-state'))).toEqual([null, null, 'selected', null]);
    });

    it('resizes a column with the keyboard and binds the sizing model', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" [(puiColumnSizing)]="sizes">
                    <pui-column name="name" label="Name" size="200px" resizable minSize="100" maxSize="260" />
                    <pui-column name="city" label="City" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly sizes = signal<Readonly<Record<string, number>> | undefined>(undefined);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const handle = root.querySelector<HTMLElement>('th[data-column-id="name"] pui-column-resize-handle')!;

        expect(root.querySelector('th[data-column-id="city"] pui-column-resize-handle')).toBeNull();
        expect(handle.getAttribute('role')).toBe('separator');
        expect(handle.getAttribute('tabindex')).toBe('0');
        expect(handle.getAttribute('aria-label')).toBe('Resize column Name');
        expect(handle.getAttribute('aria-valuemin')).toBe('100');
        expect(handle.getAttribute('aria-valuemax')).toBe('260');
        expect(all(root, 'col')[0].style.width).toBe('200px');

        fixture.componentInstance.sizes.set({ name: 200 });
        await fixture.whenStable();
        key(handle, 'ArrowRight');
        await fixture.whenStable();
        expect(fixture.componentInstance.sizes()).toEqual({ name: 210 });
        expect(handle.getAttribute('aria-valuenow')).toBe('210');
        expect(all(root, 'col')[0].style.width).toBe('210px');
        expect(root.querySelector('table')?.classList).toContain('pui-table__table--fixed');

        key(handle, 'ArrowRight', { shiftKey: true });
        await fixture.whenStable();
        expect(fixture.componentInstance.sizes()).toEqual({ name: 260 });

        key(handle, 'Home');
        await fixture.whenStable();
        expect(fixture.componentInstance.sizes()).toEqual({ name: 100 });

        // A click on the handle does not sort
        handle.click();
        await fixture.whenStable();
        expect(root.querySelector('th[data-column-id="name"]')?.hasAttribute('aria-sort')).toBe(false);
    });

    it('emits row clicks, but not for controls inside the row', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" (puiRowClick)="clicked.push($event)" puiRowHover>
                    <pui-column name="name" />
                    <button *puiRowActions="let person" type="button" (click)="edited.push(person)">Edit</button>
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            clicked: Person[] = [];
            edited: Person[] = [];
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const rows = all(root, 'tbody tr');

        expect(root.querySelector('pui-table')?.hasAttribute('data-row-hover')).toBe(true);
        expect(rows[0].getAttribute('data-clickable')).toBe('true');
        rows[0].querySelector('td')!.click();
        rows[1].querySelector('button')!.click();
        key(rows[2], 'Enter');
        expect(fixture.componentInstance.clicked).toEqual([PEOPLE[0], PEOPLE[2]]);
        expect(fixture.componentInstance.edited).toEqual([PEOPLE[1]]);
        // The actions column is pinned to the end and has a visually hidden header
        const actionsHeader = root.querySelector('th[data-column-id="__actions"]')!;
        expect(actionsHeader.getAttribute('data-pinned')).toBe('end');
        expect(actionsHeader.querySelector('.sr-only')).not.toBeNull();
    });

    it('paginates rows and binds the page model', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" [(puiPagination)]="page">
                    <pui-column name="name" />
                    <pui-table-pagination pageSize="3">
                        <pui-table-page-size>Rows per page</pui-table-page-size>
                    </pui-table-pagination>
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly page = signal<TablePaginationState | undefined>(undefined);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;

        expect(columnTexts(root, 'name')).toEqual(['Mara', 'Jonas', 'Alice']);
        const size = root.querySelector<HTMLSelectElement>('pui-table-page-size select')!;
        expect(size.value).toBe('3');
        expect(root.querySelector('table')?.getAttribute('aria-rowcount')).toBe('5');
        expect(all(root, 'tbody tr').map((row) => row.getAttribute('aria-rowindex'))).toEqual(['2', '3', '4']);

        root.querySelector<HTMLButtonElement>('.pagination-next')!.click();
        await fixture.whenStable();
        expect(columnTexts(root, 'name')).toEqual(['Bruno']);
        expect(fixture.componentInstance.page()).toEqual({ pageIndex: 1, pageSize: 3 });
        expect(all(root, 'tbody tr')[0].getAttribute('aria-rowindex')).toBe('5');
        size.value = '15';
        size.dispatchEvent(new Event('change'));
        await fixture.whenStable();
        expect(size.value).toBe('15');
        expect(columnTexts(root, 'name')).toHaveLength(4);
    });

    it('filters globally and by column from the toolbar', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" [(puiGlobalFilter)]="search">
                    <pui-table-toolbar>
                        <input puiTableFilter aria-label="Search" />
                        <select puiColumnFilter="city" aria-label="City">
                            <option value="">All</option>
                            <option value="Bern">Bern</option>
                        </select>
                    </pui-table-toolbar>
                    <pui-column name="name" />
                    <pui-column name="city" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly search = signal<string | undefined>(undefined);
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const input = root.querySelector<HTMLInputElement>('input[puiTableFilter]')!;
        const select = root.querySelector<HTMLSelectElement>('select')!;

        expect(root.querySelector('pui-table-toolbar + .pui-table__scroll')).not.toBeNull();
        input.value = 'b';
        input.dispatchEvent(new Event('input'));
        await fixture.whenStable();
        expect(columnTexts(root, 'name')).toEqual(['Mara', 'Alice', 'Bruno']);
        expect(fixture.componentInstance.search()).toBe('b');

        select.value = 'Bern';
        select.dispatchEvent(new Event('change'));
        await fixture.whenStable();
        expect(columnTexts(root, 'name')).toEqual(['Mara', 'Bruno']);

        fixture.componentInstance.search.set('zzz');
        await fixture.whenStable();
        expect(input.value).toBe('zzz');
        expect(root.querySelector('pui-table-empty')).not.toBeNull();
    });

    it('hides columns, pins columns and groups headers', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people" [(puiColumnVisibility)]="visibility" [(puiColumnPinning)]="pinning">
                    <pui-column-group label="Person">
                        <pui-column name="name" label="Name" />
                        <pui-column name="age" label="Age" />
                    </pui-column-group>
                    <pui-column name="city" label="City" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly visibility = signal<Readonly<Record<string, boolean>> | undefined>({ age: false });
            readonly pinning = signal<Readonly<Record<string, 'start' | 'end' | null>> | undefined>({ city: 'start' });
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;

        // Pinned to the start: city moves first and sticks
        expect(texts(root, 'thead tr:last-child th')).toEqual(['City', 'Name']);
        const city = root.querySelector('thead th[data-column-id="city"]')!;
        expect(city.getAttribute('data-pinned')).toBe('start');
        expect(city.hasAttribute('data-pinned-edge')).toBe(true);
        expect((city as HTMLElement).style.insetInlineStart).toBe('0px');
        expect(root.querySelector('tbody td[data-column-id="city"]')?.getAttribute('data-pinned')).toBe('start');

        // Header groups span their visible columns
        const groupCells = all(root, 'thead tr:first-child th');
        expect(groupCells.map((th) => [th.textContent?.trim(), th.getAttribute('colspan')])).toEqual([
            ['', null],
            ['Person', null],
        ]);
        expect(groupCells[1].getAttribute('scope')).toBe('colgroup');

        fixture.componentInstance.visibility.set({});
        await fixture.whenStable();
        expect(texts(root, 'thead tr:last-child th')).toEqual(['City', 'Name', 'Age']);
        expect(all(root, 'thead tr:first-child th')[1].getAttribute('colspan')).toBe('2');
    });

    it('shows a full-width detail row, a footer and the empty and loading states', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people()" [busy]="busy()">
                    <pui-column name="name" label="Name">
                        <span *puiFooter="let rows">{{ rows.length }} people</span>
                    </pui-column>
                    <pui-column name="city" label="City" />
                    <p *puiRowDetail="let person; when: hasAge">Age {{ person.age }}</p>
                    <pui-table-empty>Nobody here</pui-table-empty>
                </pui-table>
            `,
        })
        class Host {
            readonly people = signal(PEOPLE);
            readonly busy = signal(false);
            hasAge = (person: Person) => person.age !== null;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;

        const details = all(root, 'tr.pui-table__detail-row td');
        expect(details.map((td) => td.textContent?.trim())).toEqual(['Age 34', 'Age 28', 'Age 51']);
        expect(details[0].getAttribute('colspan')).toBe('2');
        expect(root.querySelector('tfoot td[data-column-id="name"]')?.textContent?.trim()).toBe('4 people');

        fixture.componentInstance.busy.set(true);
        await fixture.whenStable();
        expect(root.querySelector('table')?.getAttribute('aria-busy')).toBe('true');
        expect(root.querySelector('tr.pui-table__detail-row td')).toBe(details[0]);
        expect(root.querySelector('pui-table > pui-table-loading')).not.toBeNull();

        fixture.componentInstance.busy.set(false);
        fixture.componentInstance.people.set([]);
        await fixture.whenStable();
        expect(root.querySelector('.pui-table__state')?.textContent?.trim()).toBe('Nobody here');
        expect(root.querySelector('.pui-table-status')?.textContent?.trim()).toBe('No entries');

        fixture.componentInstance.busy.set(true);
        await fixture.whenStable();
        expect(root.querySelector('.pui-table__state pui-table-loading')).not.toBeNull();
        expect(root.querySelector('table')?.getAttribute('aria-busy')).toBe('true');
    });

    it('lists hideable columns in the column visibility menu', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [data]="people">
                    <pui-table-toolbar><pui-column-visibility-menu /></pui-table-toolbar>
                    <pui-selection-column />
                    <pui-column name="name" label="Name" [hideable]="false" />
                    <pui-column name="city" label="City" />
                </pui-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const trigger = root.querySelector<HTMLButtonElement>('.pui-column-visibility-menu__trigger')!;
        expect(trigger.textContent?.trim()).toBe('Columns');

        trigger.click();
        await fixture.whenStable();
        const items = all(document.body, '.pui-column-visibility-menu__item');
        expect(items.map((item) => [item.textContent?.trim(), item.getAttribute('aria-checked')])).toEqual([
            ['City', 'true'],
        ]);
        items[0].click();
        await fixture.whenStable();
        expect(texts(root, 'thead th[data-column-id="city"]')).toEqual([]);
    });
});
