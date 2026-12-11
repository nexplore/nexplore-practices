import { inject, Pipe, PipeTransform } from '@angular/core';
import { PUI_LABELS, PuiLabelKey, PuiLabelParams } from './labels';

/**
 * Resolves a label key through the reactive `PUI_LABELS` signal token.
 *
 * ```html
 * <span>{{ 'Practices.Labels_Optional' | puiLabel }}</span>
 * <span>{{ 'Practices.Labels_Table_ClickToSort' | puiLabel: { dir: 'ascending' } }}</span>
 * ```
 */
@Pipe({
    name: 'puiLabel',
    pure: false,
})
export class PuiLabelPipe implements PipeTransform {
    private readonly _labels = inject(PUI_LABELS);

    transform(key: PuiLabelKey | null | undefined, params?: PuiLabelParams): string {
        if (!key) {
            return '';
        }
        return this._labels()(key, params);
    }
}
