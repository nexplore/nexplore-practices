import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { translateTableColumnLabel } from '../sort/table-sort.util';
import { TableColumnItem } from '../table-view-source';

/**
 * Renders the translated label of a `TableColumnItem` (using `columnLabel`, `columnLabelKey`,
 * or `columnTranslationPrefix` + `fieldName` from the enclosing `puiTableViewSource`).
 */
@Component({
    selector: 'pui-table-column-label',
    template: `{{ label() }}`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-table-column-label' },
})
export class PuiTableColumnLabelComponent {
    private readonly _viewSource = inject(PuiTableViewSourceDirective, { optional: true });
    private readonly _translate = inject(TranslateService);

    readonly column = input.required<TableColumnItem<any>>();

    readonly prefix = input<string | undefined>(undefined);

    private readonly _translationsChange = toSignal(
        merge(this._translate.onLangChange, this._translate.onTranslationChange, this._translate.onDefaultLangChange),
    );

    readonly label = computed(() => {
        this._translationsChange();
        const col = this.column();
        const resolved = this._viewSource?.getColumn(col) ?? col;
        const prefix =
            this.prefix() ??
            (this._viewSource?.columnTranslationPrefix() ||
                this._viewSource?.currentTableViewSource()?.columnTranslationPrefix);
        return translateTableColumnLabel(resolved, this._translate, prefix) ?? '';
    });
}
