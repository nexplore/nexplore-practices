import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input } from '@angular/core';
import { PuiLabelPipe } from '../../labels/label.pipe';
import { PuiIconComponent } from '../../icons/icon.component';
import { PuiBuiltInIconName } from '../../icons/icon-names';
import { PuiColumnResizeDirective, PuiColumnResizeHandleComponent } from '../behaviors/column-resize.directive';
import { PuiSortHeaderDirective } from '../behaviors/sort-header.directive';
import { TableColumnModel } from '../core/table-feature';
import { PuiTableHost } from '../table-host';

/**
 * Header cell of a column (`<th pui-header-cell>` in `pui-table`, `<div pui-header-cell>` in `pui-grid-table`).
 * Shows the column's `*puiHeader` template or label, a sort button with `puiSortHeader` and a resize handle with
 * `puiColumnResize`.
 */
@Component({
    selector: '[pui-header-cell]',
    template: `
        @if (sort?.active()) {
            <button type="button" class="pui-header-cell__sort">
                <ng-container [ngTemplateOutlet]="content" />
                <pui-icon
                    [name]="sortIcon()"
                    class="pui-header-cell__sort-icon"
                    [attr.data-direction]="sort?.direction()"
                />
                @if (sort?.priority(); as priority) {
                    <span class="pui-header-cell__sort-priority" aria-hidden="true">{{ priority }}</span>
                }
            </button>
        } @else {
            <ng-container [ngTemplateOutlet]="content" />
        }
        @if (resize?.active()) {
            <pui-column-resize-handle
                [label]="'Practices.Labels_Table_ResizeColumn' | puiLabel: { column: label() }"
            />
        }
        <ng-template #content>
            @if (template(); as template) {
                <ng-container [ngTemplateOutlet]="template" />
            } @else if (hideLabel()) {
                <span class="sr-only">{{ label() }}</span>
            } @else {
                <span class="pui-header-cell__label">{{ label() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, PuiColumnResizeHandleComponent, PuiIconComponent, PuiLabelPipe],
    host: {
        class: 'pui-header-cell',
        '[attr.role]': 'role()',
        '[attr.data-column-id]': 'column().id',
        '[attr.data-align]': 'align()',
    },
})
export class PuiHeaderCellComponent<TData = any> {
    private readonly _host = inject<PuiTableHost<TData>>(PuiTableHost);
    protected readonly sort = inject(PuiSortHeaderDirective, { self: true, optional: true });
    protected readonly resize = inject(PuiColumnResizeDirective, { self: true, optional: true });

    readonly column = input.required<TableColumnModel<TData>>();

    private readonly _definition = computed(() => this._host.columnDefinition(this.column().id));
    readonly label = computed(() => this.column().def.label ?? this.column().id);
    protected readonly template = computed(() => this._definition()?.headerTemplate());
    protected readonly hideLabel = computed(() => !!this._definition()?.hideHeaderLabel());
    protected readonly align = computed(() => this._definition()?.align() ?? 'start');
    protected readonly role = computed(() => (this._host.layout === 'grid' ? 'columnheader' : null));
    protected readonly sortIcon = computed<PuiBuiltInIconName>(() => {
        const direction = this.sort?.direction();
        if (direction === 'asc') return 'sort-asc';
        if (direction === 'desc') return 'sort-desc';
        return 'sort-none';
    });

    constructor() {
        const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        effect((onCleanup) => onCleanup(this._host.observeColumnWidth(this.column().id, element)));
    }
}
