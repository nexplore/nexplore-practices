import { Directive, inject, signal } from '@angular/core';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { map, timer } from 'rxjs';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiToolbarActionComponent, PuiToolbarComponent, PuiToolbarGroupComponent } from '../toolbar/toolbar';
import { defineStateKey, defineTableFeature, TableRow } from './core';
import { PUI_TABLE } from './index';
import { TableViewSource } from './table-view-source';
import { PuiTableHost } from './table-host';

interface Person {
    id: number;
    name: string;
    email: string;
    role: string;
    city: string;
    age: number;
    notes: string;
}

const FIRST = ['Mara', 'Jonas', 'Alice', 'Bruno', 'Chiara', 'David', 'Elena', 'Fabio', 'Gina', 'Hugo', 'Ines', 'Luca'];
const ROLES = ['Developer', 'Designer', 'Product owner', 'Tester'];
const CITIES = ['Bern', 'Zürich', 'Basel', 'Lugano', 'Genève'];

const people = (count: number): Person[] =>
    Array.from({ length: count }, (_, index) => {
        const name = `${FIRST[index % FIRST.length]} ${String.fromCharCode(65 + (index % 26))}.`;
        return {
            id: index + 1,
            name,
            email: `${name.split(' ')[0].toLowerCase()}${index + 1}@example.com`,
            role: ROLES[index % ROLES.length],
            city: CITIES[(index * 3) % CITIES.length],
            age: 24 + ((index * 7) % 37),
            notes: `Joined in ${2015 + (index % 10)}, works on ${['web', 'mobile', 'data', 'platform'][index % 4]} projects.`,
        };
    });

const average = (rows: readonly TableRow<Person>[]) =>
    rows.length ? Math.round(rows.reduce((sum, row) => sum + row.item.age, 0) / rows.length) : 0;

/** A server-like view source: loads pages after a short delay */
const createViewSource = (count: number) => {
    const all = people(count);
    return new TableViewSource<Person>({ columns: ['name', 'role', 'city', 'age'] }, (params) => {
        const ordering = params.orderings?.[0];
        const sorted = ordering
            ? [...all].sort((a, b) => {
                  const field = ordering.field as keyof Person;
                  const result = String(a[field]).localeCompare(String(b[field]), undefined, { numeric: true });
                  return ordering.direction === 1 ? -result : result;
              })
            : all;
        const skip = params.skip ?? 0;
        const take = params.take ?? count;
        return timer(400).pipe(map(() => ({ data: sorted.slice(skip, skip + take), total: count })));
    });
};

// --- Example of a custom feature: row expansion -------------------------------------------------------------------

/** State slice of the example feature: the expanded items */
const EXPANDED_STATE = defineStateKey<readonly unknown[]>('expanded', () => []);

/** A custom feature, written against the same contract as the built-in ones */
const EXPANSION = defineTableFeature('expansion', ({ table }) => {
    const expanded = table.state(EXPANDED_STATE);
    const isExpanded = (item: unknown) => expanded().includes(item);
    return {
        expanded: expanded.asReadonly(),
        isExpanded,
        toggle: (item: unknown) =>
            expanded.update((list) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item])),
        expandAll: () => expanded.set(table.rows().map((row) => row.item)),
        collapseAll: () => expanded.set([]),
    };
});

/** Registers the feature on the table it is placed on and exposes its API to the template */
@Directive({ selector: '[exampleRowExpansion]', exportAs: 'rowExpansion' })
class ExampleRowExpansionDirective {
    readonly api = inject(PuiTableHost).core.use(EXPANSION);
}

// -------------------------------------------------------------------------------------------------------------------

const meta: Meta = {
    title: 'PUI/table',
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [
                PuiButtonDirective,
                PuiIconComponent,
                PUI_TABLE,
                ExampleRowExpansionDirective,
                PuiToolbarComponent,
                PuiToolbarActionComponent,
                PuiToolbarGroupComponent,
            ],
        }),
    ],
};

export default meta;

type Story = StoryObj;

/** A story that renders `template` and shows it as its source */
const story = (template: string, props: Record<string, unknown> = {}, description?: string): Story => ({
    render: () => ({ template, props }),
    parameters: {
        docs: { source: { code: template.trim(), language: 'html' }, description: { story: description } },
    },
});

export const MinimalNativeTable: Story = story(
    `
<pui-table [data]="people" caption="Team members">
    <pui-column name="name" label="Name" />
    <pui-column name="role" label="Role" />
    <pui-column name="city" label="City" />
</pui-table>`,
    { people: people(4) },
    'Columns are `pui-column` elements; without `*puiCell` a cell shows `item[name]`.',
);

export const FullFeaturedNativeTable: Story = story(
    `
<pui-table
    [data]="people"
    caption="Team members"
    puiSelection="multi"
    comparisonKey="id"
    [(selected)]="selected"
    [(puiSorting)]="sort"
    multiSort
    [(puiColumnSizing)]="sizes"
    [(puiColumnVisibility)]="visibility"
    [(puiGlobalFilter)]="search"
    puiRowHover
>
    <pui-table-toolbar>
        <input puiTableFilter class="border-input border px-2 py-1" placeholder="Search" aria-label="Search" />
        <span class="pui-select-trigger">
        <select puiColumnFilter="city" aria-label="City">
            <option value="">All cities</option>
            <option value="Bern">Bern</option>
            <option value="Zürich">Zürich</option>
            <option value="Basel">Basel</option>
        </select>
        <pui-icon name="chevron-down" />
        </span>
        <pui-column-visibility-menu />
    </pui-table-toolbar>

    <pui-selection-column pinned="start" />
    <pui-column name="name" label="Name" size="12rem" sortable resizable pinned="start" />
    <pui-column name="email" label="E-mail" size="16rem" resizable>
        <a *puiCell="let person; of: people" class="text-link underline" [href]="'mailto:' + person.email">{{ person.email }}</a>
    </pui-column>
    <pui-column name="role" label="Role" sortable resizable />
    <pui-column name="city" label="City" sortable resizable />
    <pui-column name="age" label="Age" align="end" sortable resizable minSize="64">
        <span *puiFooter="let rows">Ø {{ average(rows) }}</span>
    </pui-column>
    <button *puiRowActions="let person" type="button" puiButton size="small" (click)="edited.set(person.name)">Edit</button>

    <pui-table-pagination pageSize="5">
        <pui-table-page-size [pageSizeOptions]="[5, 10, 15, 25]">Rows per page</pui-table-page-size>
    </pui-table-pagination>
</pui-table>
<p class="mt-2 text-sm" role="status">
    @if(selected().length){ {{ selected().length }} selected } @if(edited() !== '-'){ Editing {{ edited() }} }
</p>`,
    {
        people: people(23),
        selected: signal<readonly Person[]>([]),
        sort: signal([{ id: 'name', direction: 'asc' }]),
        sizes: signal({}),
        visibility: signal({ email: false }),
        search: signal(''),
        edited: signal('-'),
        average,
    },
    'Selection, single and multi sort (Shift+click), resizing (drag, arrow keys, double-click to fit), pinned columns, ' +
        'column visibility, global and column filters, pagination, a footer and row actions. All state is bound two-way.',
);

export const FullFeaturedGridTable: Story = story(
    `
<pui-grid-table
    [data]="people"
    label="Team members"
    puiSelection="multi"
    comparisonKey="id"
    [(selected)]="selected"
    [(puiSorting)]="sort"
    [(puiColumnSizing)]="sizes"
    [(puiColumnVisibility)]="visibility"
    (puiRowClick)="opened.set($event.name)"
>
    <pui-table-toolbar>
        <input puiTableFilter class="border-input border px-2 py-1" placeholder="Search" aria-label="Search" />
        <pui-column-visibility-menu />
    </pui-table-toolbar>

    <pui-selection-column pinned="start" />
    <pui-column name="name" label="Name" size="12rem" sortable resizable pinned="start" />
    <pui-column name="email" label="E-mail" size="minmax(14rem, 2fr)" resizable />
    <pui-column name="role" label="Role" size="1fr" sortable resizable />
    <pui-column name="city" label="City" size="1fr" sortable resizable />
    <pui-column name="age" label="Age" size="6rem" align="end" sortable resizable>
        <span *puiFooter="let rows">Ø {{ average(rows) }}</span>
    </pui-column>
    <pui-toolbar *puiRowActions="let person; label: 'Actions'" [titleKey]="'Actions for ' + person.name">
        <pui-toolbar-action icon="edit" label="Edit" (triggered)="opened.set('Edit ' + person.name)" />
        <pui-toolbar-group label="Details">
            <pui-toolbar-action icon="info" label="Show notes" (triggered)="opened.set(person.notes)" />
            <pui-toolbar-action icon="file" label="Show contact" (triggered)="opened.set(person.email)" />
        </pui-toolbar-group>
    </pui-toolbar>

    <pui-table-pagination pageSize="5">
        <pui-table-page-size [pageSizeOptions]="[5, 10, 15, 25]">Rows per page</pui-table-page-size>
    </pui-table-pagination>
</pui-grid-table>
<p class="mt-2 text-sm" role="status">@if(selected().length){ {{ selected().length }} selected } @if(opened() !== '-'){ {{ opened() }} }</p>`,
    {
        people: people(23),
        selected: signal<readonly Person[]>([]),
        sort: signal([]),
        sizes: signal({}),
        visibility: signal({}),
        opened: signal('-'),
        average,
    },
    'The same columns, directives and state on a CSS grid: column sizes are grid tracks, resizing sets a track to pixels. ' +
        'Click a row to open it (`(puiRowClick)`); Space selects it.',
);

export const GridMultiLineRowsWithAreas: Story = story(
    `
<pui-grid-table [data]="people" label="Team members" puiRowHover>
    <pui-row-layout
        areas="'name role city actions' 'email email notes actions'"
        columns="minmax(10rem, 1fr) 1fr 1fr auto"
    />
    <pui-column name="name" label="Name" sortable resizable>
        <strong *puiCell="let person; of: people">{{ person.name }}</strong>
    </pui-column>
    <pui-column name="role" label="Role" sortable resizable />
    <pui-column name="city" label="City" resizable />
    <pui-column name="email" label="E-mail" />
    <pui-column name="notes" label="Notes" />
    <button *puiRowActions="let person" type="button" puiButton size="small">Edit</button>
</pui-grid-table>`,
    { people: people(5) },
    'A row template places each cell in a named area: every row spans two lines, e-mail spans two tracks, the actions ' +
        'span both lines. The header follows the same template. Cells keep the column order for screen readers ' +
        '(`aria-colindex`); columns owning one track stay resizable.',
);

export const GridGroupedHeadersAndDetailRows: Story = story(
    `
<pui-grid-table [data]="people" label="Team members" exampleRowExpansion #expansion="rowExpansion">
    <pui-column name="toggle" label="Details" size="min-content" [hideable]="false">
        <button
            *puiCell="let person; of: people"
            type="button"
            puiButton
            size="small"
            [attr.aria-expanded]="expansion.api.isExpanded(person)"
            (click)="expansion.api.toggle(person)"
        >
            {{ expansion.api.isExpanded(person) ? 'Hide' : 'Show' }}
        </button>
    </pui-column>
    <pui-column-group label="Person">
        <pui-column name="name" label="Name" size="1fr" />
        <pui-column name="age" label="Age" size="5rem" align="end" />
    </pui-column-group>
    <pui-column-group label="Work">
        <pui-column name="role" label="Role" size="1fr" />
        <pui-column name="city" label="City" size="1fr" />
    </pui-column-group>
    <div *puiRowDetail="let person; when: expansion.api.isExpanded">
        <strong>{{ person.name }}</strong>: {{ person.notes }} ({{ person.email }})
    </div>
</pui-grid-table>`,
    { people: people(6) },
    '`pui-column-group` adds a header row whose cells span the tracks of their columns. `*puiRowDetail` renders a ' +
        'full-width row (`grid-column: 1 / -1`) below the rows it applies to.',
);

export const GridResponsiveTableToCards: Story = story(
    `
<div class="resize-x overflow-auto border p-2" style="width: 900px; max-width: 100%">
    <pui-grid-table [data]="people" label="Team members" puiSelection>
        <pui-row-layout minWidth="640" areas="'selection name role city age'" columns="auto 2fr 1fr 1fr 5rem" />
        <pui-row-layout minWidth="400" areas="'selection name name' 'selection role city'" columns="auto 1fr 1fr" />
        <pui-row-layout areas="'selection name' 'selection role' 'selection city'" columns="auto 1fr" header="hidden" labels />
        <pui-selection-column />
        <pui-column name="name" label="Name" sortable />
        <pui-column name="role" label="Role" />
        <pui-column name="city" label="City" />
        <pui-column name="age" label="Age" align="end" />
    </pui-grid-table>
</div>`,
    { people: people(5) },
    'Resize the box: the row layout follows the width of the table (largest `minWidth` that fits). Wide it is a table, ' +
        'medium two lines per row, narrow stacked cards with labels and a visually hidden header. The column definitions ' +
        'do not change; columns missing in a layout (age) are not shown in it.',
);

export const CustomFeature: Story = story(
    `
<pui-table [data]="people" caption="Row expansion as a custom feature" exampleRowExpansion #expansion="rowExpansion">
    <pui-table-toolbar>
        <button type="button" puiButton size="small" (click)="expansion.api.expandAll()">Expand all</button>
        <button type="button" puiButton size="small" (click)="expansion.api.collapseAll()">Collapse all</button>
        <span>{{ expansion.api.expanded().length }} expanded</span>
    </pui-table-toolbar>
    <pui-column name="toggle" label="Details" size="min-content">
        <button
            *puiCell="let person; of: people"
            type="button"
            puiButton
            size="small"
            [attr.aria-expanded]="expansion.api.isExpanded(person)"
            (click)="expansion.api.toggle(person)"
        >
            {{ expansion.api.isExpanded(person) ? '−' : '+' }}
        </button>
    </pui-column>
    <pui-column name="name" label="Name" sortable />
    <pui-column name="role" label="Role" sortable />
    <p *puiRowDetail="let person; when: expansion.api.isExpanded">{{ person.notes }}</p>
</pui-table>`,
    { people: people(5) },
    'The `EXPANSION` feature of this story (see its source) is written with `defineTableFeature` like the built-in ones: ' +
        'a state slice, a derived check and commands. A small directive registers it on the table.',
);

export const ServerDataWithViewSource: Story = story(
    `
<pui-table [puiTableViewSource]="source" caption="Loaded page by page">
    <pui-column name="name" label="Name" sortable />
    <pui-column name="role" label="Role" sortable />
    <pui-column name="city" label="City" sortable />
    <pui-column name="age" label="Age" align="end" sortable />
    <pui-table-pagination pageSize="5" showFirstAndLastPageButton />
</pui-table>`,
    { source: createViewSource(42) },
    'With `[puiTableViewSource]` the source loads the rows; sorting and paging are sent to it.',
);

export const InfiniteScroll: Story = story(
    `
<div class="h-96 overflow-auto" tabindex="0" role="region" aria-label="Infinite scrolling table">
    <pui-grid-table [puiTableViewSource]="source" puiInfiniteScroll="15" label="Infinite scrolling">
        <pui-column name="name" label="Name" size="2fr" />
        <pui-column name="role" label="Role" size="1fr" />
        <pui-column name="city" label="City" size="1fr" />
    </pui-grid-table>
</div>`,
    { source: createViewSource(80) },
    '`puiInfiniteScroll` loads the next rows when the end of the table scrolls into view.',
);

export const EmptyAndLoading: Story = story(
    `
<pui-table [data]="[]" [busy]="busy()" caption="No rows">
    <pui-column name="name" label="Name" />
    <pui-table-empty>Nobody here yet.</pui-table-empty>
</pui-table>
<button type="button" puiButton size="small" class="mt-2" (click)="busy.set(!busy())">Toggle loading</button>`,
    { busy: signal(false) },
);
