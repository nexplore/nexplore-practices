import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    forwardRef,
    inject,
    input,
    numberAttribute,
} from '@angular/core';
import { TableColumnDef } from '../core/table-feature';
import { PuiCellAlign, PuiCellPlacement, PuiColumnDefinition } from '../table-host';
import { CssGridSize } from '../table.types';
import { PuiCellDefDirective, PuiFooterDefDirective, PuiHeaderDefDirective } from './cell-templates.directive';
import { PuiColumnGroupComponent } from './column-group.component';

const optionalNumber = (value: unknown) =>
    value === undefined || value === null || value === '' ? undefined : numberAttribute(value);
const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));

/**
 * A column of `pui-table` / `pui-grid-table`. It owns the header, cell and footer templates of the column and its
 * definition (size, sorting, resizing, pinning, filtering). Without `*puiCell` it shows `item[name]`.
 *
 * ```html
 * <pui-column name="name" label="Name" size="1fr" sortable resizable>
 *     <a *puiCell="let person" [routerLink]="person.id">{{ person.name }}</a>
 * </pui-column>
 * ```
 */
@Component({
    selector: 'pui-column',
    template: '',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: PuiColumnDefinition, useExisting: forwardRef(() => PuiColumnComponent) }],
    host: { class: 'pui-column' },
})
export class PuiColumnComponent<TData = any> extends PuiColumnDefinition<TData> {
    private readonly _group = inject(PuiColumnGroupComponent, { optional: true });

    /** Id of the column, also the default value accessor (`item[name]`) */
    readonly name = input.required<string>();
    readonly label = input<string | undefined>(undefined);
    readonly size = input<CssGridSize | undefined>(undefined);
    readonly minSize = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
    readonly maxSize = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
    readonly sortable = input(false, { transform: booleanAttribute });
    readonly sortValue = input<((item: TData) => unknown) | undefined>(undefined);
    readonly resizable = input(false, { transform: booleanAttribute });
    readonly hideable = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
    readonly filterValue = input<((item: TData) => unknown) | undefined>(undefined);
    readonly filterFn = input<((item: TData, filter: unknown) => boolean) | undefined>(undefined);
    readonly pinned = input<'start' | 'end' | null | undefined>(undefined);
    readonly alignment = input<PuiCellAlign>('start', { alias: 'align' });
    readonly meta = input<Readonly<Record<string, unknown>> | undefined>(undefined);

    /** `pui-grid-table`: named area of the row layout the cell is placed in */
    readonly area = input<string | undefined>(undefined);
    /** `pui-grid-table`: first grid column line of the cell */
    readonly colStart = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
    /** Number of grid tracks (`pui-grid-table`) or table columns the cell spans */
    readonly colSpan = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
    /** `pui-grid-table`: first grid row line of the cell within the row */
    readonly rowStart = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
    /** `pui-grid-table`: number of grid rows the cell spans within the row */
    readonly rowSpan = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

    private readonly _cell = contentChild(PuiCellDefDirective);
    private readonly _header = contentChild(PuiHeaderDefDirective);
    private readonly _footer = contentChild(PuiFooterDefDirective);

    readonly cellTemplate = computed(() => this._cell()?.template);
    readonly headerTemplate = computed(() => this._header()?.template);
    readonly footerTemplate = computed(() => this._footer()?.template);
    readonly align = this.alignment;
    readonly group = computed(() => this._group?.label() ?? null);
    readonly hideHeaderLabel = computed(() => false);

    readonly placement = computed<PuiCellPlacement>(() => ({
        area: this.area(),
        colStart: this.colStart(),
        colSpan: this.colSpan(),
        rowStart: this.rowStart(),
        rowSpan: this.rowSpan(),
    }));

    readonly def = computed<TableColumnDef<TData>>(() => ({
        id: this.name(),
        label: this.label(),
        size: this.size(),
        minSize: this.minSize(),
        maxSize: this.maxSize(),
        sortable: this.sortable(),
        sortValue: this.sortValue(),
        resizable: this.resizable(),
        hideable: this.hideable(),
        filterValue: this.filterValue(),
        filterFn: this.filterFn(),
        pinned: this.pinned(),
        meta: this.meta(),
    }));
}
