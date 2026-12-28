import { computed, Directive, forwardRef, inject, input, TemplateRef } from '@angular/core';
import { TableColumnDef, TableRow } from '../core/table-feature';
import { PuiCellContext, PuiColumnDefinition, PuiFooterContext } from '../table-host';

/**
 * Actions of a row, rendered in a trailing actions column (pinned to the end by default):
 *
 * ```html
 * <span *puiRowActions="let person">
 *     <button puiButton (click)="edit(person)">Edit</button>
 * </span>
 * ```
 */
@Directive({
    selector: '[puiRowActions]',
    providers: [{ provide: PuiColumnDefinition, useExisting: forwardRef(() => PuiRowActionsDirective) }],
})
export class PuiRowActionsDirective<TData = any> extends PuiColumnDefinition<TData> {
    private readonly _template = inject<TemplateRef<PuiCellContext<TData>>>(TemplateRef);

    /** Header text of the actions column */
    readonly puiRowActionsLabel = input('');
    readonly puiRowActionsPinned = input<'start' | 'end' | null>('end');

    readonly cellTemplate = computed(() => this._template);
    readonly headerTemplate = computed<TemplateRef<unknown> | undefined>(() => undefined);
    readonly footerTemplate = computed<TemplateRef<PuiFooterContext<TData>> | undefined>(() => undefined);
    readonly placement = computed(() => ({ area: 'actions' }));
    readonly align = computed(() => 'end' as const);
    readonly group = computed(() => null);
    readonly hideHeaderLabel = computed(() => !this.puiRowActionsLabel());
    readonly def = computed<TableColumnDef<TData>>(() => ({
        id: '__actions',
        label: this.puiRowActionsLabel(),
        size: 'min-content',
        hideable: false,
        pinned: this.puiRowActionsPinned(),
    }));

    static ngTemplateContextGuard<T>(_dir: PuiRowActionsDirective<T>, _ctx: unknown): _ctx is PuiCellContext<T> {
        return true;
    }
}

/** Context of a `*puiRowDetail` template */
export interface PuiRowDetailContext<TData = unknown> {
    $implicit: TData;
    row: TableRow<TData>;
}

/**
 * A full-width row below a data row (details, inline forms, expansion). It spans all columns / grid tracks and is
 * shown for the rows `when` returns true for (all rows without `when`):
 *
 * ```html
 * <div *puiRowDetail="let person; when: isExpanded">{{ person.notes }}</div>
 * ```
 */
@Directive({ selector: '[puiRowDetail]' })
export class PuiRowDetailDirective<TData = any> {
    readonly template = inject<TemplateRef<PuiRowDetailContext<TData>>>(TemplateRef);
    readonly puiRowDetailWhen = input<((item: TData) => boolean) | undefined>(undefined);

    shows(item: TData): boolean {
        const when = this.puiRowDetailWhen();
        return when ? when(item) : true;
    }

    static ngTemplateContextGuard<T>(_dir: PuiRowDetailDirective<T>, _ctx: unknown): _ctx is PuiRowDetailContext<T> {
        return true;
    }
}
