import { Directive, inject, input, TemplateRef } from '@angular/core';
import { PuiCellContext, PuiFooterContext } from '../table-host';

/**
 * Cell content of a column: `<span *puiCell="let item">{{ item.name }}</span>`.
 * `let row = row` gives the `TableRow` (id, index), `let column = column` the column.
 */
@Directive({ selector: '[puiCell]' })
export class PuiCellDefDirective<TData = any> {
    readonly template = inject<TemplateRef<PuiCellContext<TData>>>(TemplateRef);

    /** Type of the items, only used to type `let item` in the template: `*puiCell="let item; of: people"` */
    readonly puiCellOf = input<readonly TData[] | null | undefined>(undefined);

    static ngTemplateContextGuard<T>(_dir: PuiCellDefDirective<T>, _ctx: unknown): _ctx is PuiCellContext<T> {
        return true;
    }
}

/** Header content of a column instead of its label: `<span *puiHeader>Name <small>(required)</small></span>`. */
@Directive({ selector: '[puiHeader]' })
export class PuiHeaderDefDirective {
    readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Footer content of a column, `let rows` are the displayed rows: `<b *puiFooter="let rows">{{ rows.length }}</b>`. */
@Directive({ selector: '[puiFooter]' })
export class PuiFooterDefDirective<TData = any> {
    readonly template = inject<TemplateRef<PuiFooterContext<TData>>>(TemplateRef);

    static ngTemplateContextGuard<T>(_dir: PuiFooterDefDirective<T>, _ctx: unknown): _ctx is PuiFooterContext<T> {
        return true;
    }
}
