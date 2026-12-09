import { afterNextRender, Directive, effect, inject, input, signal, untracked } from '@angular/core';
import { PuiTableColumnComponent } from './table-column.component';

/**
 * Translates the column label, either by the key given as attribute value or by the key given as content.
 * Example:
 * ```
 * <pui-table-column translate>Labels.xyz</pui-table-column>
 * <pui-table-column translate="Labels.xyz" [translateParams]="{ count: 1 }"></pui-table-column>
 * ```
 *
 * The key is applied as `columnLabelKey` to the column, which is translated by the column component.
 */
@Directive({
    selector: 'pui-table-column[translate]',
})
export class PuiTableColumnTranslateDirective {
    private readonly _column = inject(PuiTableColumnComponent);

    /** The translation key, if empty the content of the column is used as key */
    readonly translate = input<string | undefined>(undefined);

    readonly translateParams = input<Record<string, unknown> | undefined>(undefined);

    // The key read from the content of the column (rendered after the first render)
    private readonly _contentKey = signal<string | undefined>(undefined);

    constructor() {
        afterNextRender({
            write: () => {
                if (this.translate()) {
                    return;
                }

                // The content is replaced by the translated label, which the column renders when it has no content elements
                const content = this._column.content().nativeElement;
                const key = content.textContent?.trim();
                if (key) {
                    content.textContent = '';
                    this._contentKey.set(key);
                }
            },
        });

        effect(() => {
            const columnLabelKey = this.translate() || this._contentKey();
            const columnLabelKeyParams = this.translateParams();
            if (columnLabelKey) {
                untracked(() => this._column.patchColumn({ columnLabelKey, columnLabelKeyParams }));
            }
        });
    }
}
