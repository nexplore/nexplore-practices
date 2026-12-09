import { ChangeDetectionStrategy, Component, forwardRef, input, linkedSignal, output } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconSearchComponent } from '../icons/icon-search.component';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';

/**
 * A search field for the content of a page. Use `[(searchTerm)]`, `(searchTermChange)` or a form control.
 */
@Component({
    selector: 'pui-inpage-search',
    imports: [FormsModule, TranslateModule, PuiIconSearchComponent, PuiIconSpinnerComponent],
    templateUrl: './inpage-search.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuiInpageSearchComponent),
        },
    ],
})
export class PuiInpageSearchComponent implements ControlValueAccessor {
    readonly placeholder = input<string>();

    readonly label = input<string>();

    readonly pending = input<boolean | null>();

    readonly searchTerm = input<string | undefined>();

    /** Emits the search term the user typed. */
    readonly searchTermChange = output<string | undefined>();

    /** The search term in the field: the bound `searchTerm`, or the value of the form control, or what the user typed. */
    protected readonly value = linkedSignal(() => this.searchTerm());

    private _onChange?: (searchTerm: string | undefined) => void;

    protected onSearchTermChange(searchTerm: string | undefined) {
        this.value.set(searchTerm);
        this._onChange?.(searchTerm);
        this.searchTermChange.emit(searchTerm);
    }

    writeValue(value: string | undefined): void {
        this.value.set(value ?? undefined);
    }

    registerOnChange(fn: (searchTerm: string | undefined) => void): void {
        this._onChange = fn;
    }

    registerOnTouched(_fn: () => void): void {}
}
