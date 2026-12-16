import {
    ChangeDetectionStrategy,
    Component,
    computed,
    forwardRef,
    inject,
    input,
    TemplateRef,
    viewChild,
} from '@angular/core';
import { PuiLabelPipe } from '../../labels/label.pipe';
import { PuiCheckboxComponent } from '../../checkbox/checkbox.component';
import { SELECTION } from '../core/features/selection.feature';
import { TableColumnDef } from '../core/table-feature';
import { PuiCellContext, PuiColumnDefinition, PuiFooterContext, PuiTableHost } from '../table-host';

/**
 * Column with a checkbox per row and a "select all" checkbox (indeterminate when some rows are selected) in the
 * header. Needs `puiSelection` on the table. Place it where the column should appear, usually first.
 *
 * ```html
 * <pui-table [data]="people" puiSelection="multi" [(selected)]="selected">
 *     <pui-selection-column />
 *     <pui-column name="name" />
 * </pui-table>
 * ```
 */
@Component({
    selector: 'pui-selection-column',
    template: `
        <ng-template #header>
            @if (selection.mode() === 'multi') {
                <pui-checkbox
                    class="pui-selection-column__checkbox"
                    inline
                    [size]="16"
                    [checked]="selection.allSelected()"
                    [indeterminate]="selection.someSelected()"
                    [title]="'Practices.Labels_Table_SelectAll' | puiLabel"
                    (checkedChange)="$event ? selection.selectAll() : selection.deselectAll()"
                />
            } @else {
                <span class="sr-only">{{ 'Practices.Labels_Table_Selection' | puiLabel }}</span>
            }
        </ng-template>
        <ng-template #cell let-item>
            <pui-checkbox
                class="pui-selection-column__checkbox"
                inline
                [size]="16"
                [checked]="selection.isSelected(item)"
                [title]="'Practices.Labels_Table_SelectRow' | puiLabel"
                (checkedChange)="$event ? selection.select(item) : selection.deselect(item)"
                (click)="$event.stopPropagation()"
            />
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiCheckboxComponent, PuiLabelPipe],
    providers: [{ provide: PuiColumnDefinition, useExisting: forwardRef(() => PuiSelectionColumnComponent) }],
    host: { class: 'pui-selection-column' },
})
export class PuiSelectionColumnComponent extends PuiColumnDefinition {
    protected readonly selection = inject(PuiTableHost).core.use(SELECTION);

    readonly name = input('__selection');
    readonly pinned = input<'start' | 'end' | null>(null);

    private readonly _header = viewChild.required<TemplateRef<unknown>>('header');
    private readonly _cell = viewChild.required<TemplateRef<PuiCellContext>>('cell');

    readonly cellTemplate = computed(() => this._cell());
    readonly headerTemplate = computed(() => this._header());
    readonly footerTemplate = computed<TemplateRef<PuiFooterContext> | undefined>(() => undefined);
    readonly placement = computed(() => ({ area: 'selection' }));
    readonly align = computed(() => 'center' as const);
    readonly group = computed(() => null);
    readonly hideHeaderLabel = computed(() => true);

    readonly def = computed<TableColumnDef>(() => ({
        id: this.name(),
        size: 'min-content',
        hideable: false,
        pinned: this.pinned(),
    }));
}
