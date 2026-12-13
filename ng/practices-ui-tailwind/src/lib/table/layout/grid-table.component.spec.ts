import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PUI_TABLE } from '../index';
import { parseGridAreas, splitTracks } from './row-layout.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Person {
    id: number;
    name: string;
    age: number;
    city: string;
    notes: string;
}

const PEOPLE: Person[] = [
    { id: 1, name: 'Mara', age: 34, city: 'Bern', notes: 'Team lead' },
    { id: 2, name: 'Jonas', age: 28, city: 'Zürich', notes: 'On leave' },
];

/** ResizeObserver stand-in that reports the widths the test sets */
class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    readonly targets: Element[] = [];
    constructor(private readonly _callback: ResizeObserverCallback) {
        FakeResizeObserver.instances.push(this);
    }
    observe(target: Element) {
        this.targets.push(target);
    }
    unobserve() {
        return undefined;
    }
    disconnect() {
        return undefined;
    }
    static resize(target: Element, width: number) {
        for (const observer of FakeResizeObserver.instances.filter((o) => o.targets.includes(target))) {
            observer._callback(
                [
                    {
                        target,
                        contentRect: { width },
                        borderBoxSize: [{ inlineSize: width }],
                    } as unknown as ResizeObserverEntry,
                ],
                observer as unknown as ResizeObserver,
            );
        }
    }
}

async function render<T>(component: Type<T>): Promise<ComponentFixture<T>> {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    return fixture;
}

const all = (root: ParentNode, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

describe('pui-grid-table', () => {
    beforeEach(() => {
        FakeResizeObserver.instances = [];
        (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeResizeObserver;
    });
    afterEach(() => {
        delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
        TestBed.resetTestingModule();
    });

    it('renders table semantics on a CSS grid with tracks from the column sizes', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people" label="People">
                    <pui-column name="name" label="Name" size="2fr" />
                    <pui-column name="age" label="Age" size="6rem" align="end" />
                    <pui-column name="city" label="City" />
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const grid = root.querySelector<HTMLElement>('.pui-grid-table__grid')!;

        expect(grid.getAttribute('role')).toBe('table');
        expect(grid.getAttribute('aria-label')).toBe('People');
        expect(grid.getAttribute('aria-colcount')).toBe('3');
        expect(grid.style.gridTemplateColumns).toBe('2fr 6rem auto');
        expect(all(root, '[role="rowgroup"]')).toHaveLength(2);
        expect(all(root, '[role="columnheader"]').map((h) => h.textContent?.trim())).toEqual(['Name', 'Age', 'City']);
        const rows = all(root, '.pui-grid-table__body [role="row"]');
        expect(rows).toHaveLength(2);
        expect(
            all(rows[0], '[role="cell"]').map((c) => [c.textContent?.trim(), c.getAttribute('aria-colindex')]),
        ).toEqual([
            ['Mara', '1'],
            ['34', '2'],
            ['Bern', '3'],
        ]);
    });

    it('becomes an interactive grid with selection and maps resizing to the column track', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people" puiSelection [(puiColumnSizing)]="sizes">
                    <pui-selection-column />
                    <pui-column name="name" label="Name" size="2fr" resizable />
                    <pui-column name="city" label="City" />
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
            readonly sizes = signal<Readonly<Record<string, number>> | undefined>({ name: 180 });
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const grid = root.querySelector<HTMLElement>('.pui-grid-table__grid')!;

        expect(grid.getAttribute('role')).toBe('grid');
        expect(grid.getAttribute('aria-multiselectable')).toBe('true');
        expect(grid.style.gridTemplateColumns).toBe('min-content 180px auto');
        expect(all(root, '.pui-grid-table__body [role="gridcell"]')).toHaveLength(6);

        const handle = root.querySelector<HTMLElement>('[data-column-id="name"] pui-column-resize-handle')!;
        handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        await fixture.whenStable();
        expect(fixture.componentInstance.sizes()).toEqual({ name: 170 });
        expect(grid.style.gridTemplateColumns).toBe('min-content 170px auto');
    });

    it('places cells over several lines with named areas and keeps the reading order', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people">
                    <pui-row-layout areas="'name age actions' 'notes notes actions'" columns="2fr 1fr auto" />
                    <pui-column name="name" label="Name" resizable />
                    <pui-column name="age" label="Age" resizable />
                    <pui-column name="notes" label="Notes" resizable />
                    <pui-column name="city" label="City" />
                    <button *puiRowActions="let person" type="button">Edit</button>
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const grid = root.querySelector<HTMLElement>('.pui-grid-table__grid')!;
        const pui = root.querySelector('pui-grid-table')!;

        expect(pui.getAttribute('data-row-lines')).toBe('2');
        expect(grid.style.gridTemplateColumns).toBe('2fr 1fr auto');
        // city is not part of the layout
        expect(all(root, '[role="columnheader"]').map((h) => h.getAttribute('data-column-id'))).toEqual([
            'name',
            'age',
            'notes',
            '__actions',
        ]);
        const cells = all(root.querySelector('.pui-grid-table__body [role="row"]')!, '.pui-cell');
        expect(
            cells.map((c) => [
                c.dataset['columnId'],
                c.style.gridColumn,
                c.style.gridRow,
                c.getAttribute('aria-colindex'),
            ]),
        ).toEqual([
            ['name', '1 / 2', '1 / 2', '1'],
            ['age', '2 / 3', '1 / 2', '2'],
            ['notes', '1 / 3', '2 / 3', '3'],
            ['__actions', '3 / 4', '1 / 3', '4'],
        ]);
        // The header follows the same template
        const notesHeader = root.querySelector<HTMLElement>('[role="columnheader"][data-column-id="notes"]')!;
        expect(notesHeader.style.gridColumn).toBe('1 / 3');
        // Only columns owning a single track can be resized
        expect(root.querySelector('[data-column-id="name"] pui-column-resize-handle')).not.toBeNull();
        expect(notesHeader.querySelector('pui-column-resize-handle')).toBeNull();
    });

    it('spans header groups over their columns and renders full-width detail rows', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people">
                    <pui-column-group label="Person">
                        <pui-column name="name" label="Name" />
                        <pui-column name="age" label="Age" />
                    </pui-column-group>
                    <pui-column name="city" label="City" />
                    <p *puiRowDetail="let person">{{ person.notes }}</p>
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;

        const group = root.querySelector<HTMLElement>('.pui-header-group')!;
        expect(group.textContent?.trim()).toBe('Person');
        expect(group.getAttribute('role')).toBe('columnheader');
        expect(group.style.gridColumn).toBe('1 / 3');
        expect(group.getAttribute('aria-colspan')).toBe('2');

        const bodyRows = all(root, '.pui-grid-table__body > [role="row"]');
        expect(bodyRows.map((row) => (row.className.includes('detail') ? 'detail' : 'row'))).toEqual([
            'row',
            'detail',
            'row',
            'detail',
        ]);
        const detail = root.querySelector<HTMLElement>('.pui-grid-table__detail')!;
        expect(detail.textContent?.trim()).toBe('Team lead');
        expect(detail.getAttribute('role')).toBe('cell');
        expect(detail.getAttribute('aria-colspan')).toBe('3');
    });

    it('switches row layouts with the width of the table, e.g. to stacked cards', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people">
                    <pui-row-layout minWidth="640" areas="'name age city'" />
                    <pui-row-layout areas="'name name' 'age city'" header="hidden" labels />
                    <pui-column name="name" label="Name" />
                    <pui-column name="age" label="Age" />
                    <pui-column name="city" label="City" />
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const host = root.querySelector('pui-grid-table')!;
        const head = root.querySelector('.pui-grid-table__head')!;
        const firstCell = () => root.querySelector<HTMLElement>('.pui-grid-table__body .pui-cell')!;

        // Narrow (no width yet): cards with labels and a visually hidden header
        expect(host.getAttribute('data-row-lines')).toBe('2');
        expect(head.classList).toContain('pui-grid-table__head--hidden');
        expect(firstCell().querySelector('.pui-cell__label')?.textContent?.trim()).toBe('Name');
        expect(firstCell().style.gridColumn).toBe('1 / 3');

        FakeResizeObserver.resize(host, 800);
        await fixture.whenStable();
        expect(host.getAttribute('data-row-lines')).toBe('1');
        expect(head.classList).not.toContain('pui-grid-table__head--hidden');
        expect(firstCell().querySelector('.pui-cell__label')).toBeNull();
        expect(firstCell().style.gridColumn).toBe('1 / 2');
        // Same column definitions, same reading order
        expect(all(root, '[role="columnheader"]').map((h) => h.textContent?.trim())).toEqual(['Name', 'Age', 'City']);
    });

    it('places cells by line and span without a row layout', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people">
                    <pui-column name="name" label="Name" colSpan="2" />
                    <pui-column name="age" label="Age" colStart="3" rowSpan="2" />
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const [name, age] = all(root.querySelector('.pui-grid-table__body [role="row"]')!, '.pui-cell');
        expect(name.style.gridColumn).toBe('span 2');
        expect(age.style.gridColumn).toBe('3 / span 1');
        expect(age.style.gridRow).toBe('span 2');
    });

    it('measures pinned columns for their sticky offsets', async () => {
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-grid-table [data]="people">
                    <pui-column name="name" label="Name" pinned="start" />
                    <pui-column name="age" label="Age" pinned="start" />
                    <pui-column name="city" label="City" />
                </pui-grid-table>
            `,
        })
        class Host {
            people = PEOPLE;
        }
        const fixture = await render(Host);
        const root = fixture.nativeElement as HTMLElement;
        const nameHeader = root.querySelector<HTMLElement>('[role="columnheader"][data-column-id="name"]')!;
        const ageHeader = root.querySelector<HTMLElement>('[role="columnheader"][data-column-id="age"]')!;

        FakeResizeObserver.resize(nameHeader, 120);
        await fixture.whenStable();
        expect(nameHeader.style.insetInlineStart).toBe('0px');
        expect(ageHeader.style.insetInlineStart).toBe('120px');
        expect(ageHeader.hasAttribute('data-pinned-edge')).toBe(true);
        expect(nameHeader.hasAttribute('data-pinned-edge')).toBe(false);

        const table = root.querySelector('pui-grid-table')!;
        FakeResizeObserver.resize(ageHeader, 80);
        FakeResizeObserver.resize(table, 320);
        await fixture.whenStable();
        expect(nameHeader.style.insetInlineStart).toBe('');
        expect(ageHeader.style.insetInlineStart).toBe('');

        FakeResizeObserver.resize(table, 800);
        await fixture.whenStable();
        expect(ageHeader.style.insetInlineStart).toBe('120px');
    });
});

describe('row layout parsing', () => {
    it('reads area bounds and tracks', () => {
        const parsed = parseGridAreas("'a a b' 'c . b'");
        expect(parsed.trackCount).toBe(3);
        expect(parsed.lineCount).toBe(2);
        expect(parsed.areas.get('a')).toEqual({ rowStart: 1, rowEnd: 2, colStart: 1, colEnd: 3 });
        expect(parsed.areas.get('b')).toEqual({ rowStart: 1, rowEnd: 3, colStart: 3, colEnd: 4 });
        expect(parseGridAreas('a b | c c').areas.get('c')).toEqual({ rowStart: 2, rowEnd: 3, colStart: 1, colEnd: 3 });
        expect(splitTracks('2fr minmax(8rem, 1fr)  auto')).toEqual(['2fr', 'minmax(8rem, 1fr)', 'auto']);
    });
});
