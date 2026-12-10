import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconSearchComponent } from '../icons/icon-search.component';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';

/**
 * A search field for the content of a page. Bind the search term with `[(value)]` or a Signal Forms `[formField]`.
 *
 * ```html
 * <pui-inpage-search [(value)]="searchTerm" [loading]="searching()" />
 * ```
 */
@Component({
    selector: 'pui-inpage-search',
    imports: [TranslateModule, PuiIconSearchComponent, PuiIconSpinnerComponent],
    templateUrl: './inpage-search.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-inpage-search' },
})
export class PuiInpageSearchComponent implements FormValueControl<string> {
    readonly placeholder = input<string>();

    readonly label = input<string>();

    /** Shows a spinner instead of the search icon, e.g. while the search runs. */
    readonly loading = input<boolean | null>();

    /** Whether the search field is disabled (set by the field when bound with `[formField]`). */
    readonly disabled = input(false);

    /** The search term. */
    readonly value = model('');

    /** Emits when the user leaves the search field, which marks a bound field as touched. */
    readonly touch = output<void>();

    protected onInput(searchTerm: string) {
        this.value.set(searchTerm);
    }
}
