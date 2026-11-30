import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, forwardRef, input, output, untracked } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';
import { PuiIconSearchComponent } from '../icons/icon-search.component';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';

@Component({
    selector: 'pui-inpage-search',
    standalone: true,
    imports: [AsyncPipe, FormsModule, TranslateModule, PuiIconSearchComponent, PuiIconSpinnerComponent],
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

    readonly pending = input<boolean>();

    readonly searchTerm = input<string | undefined>();

    readonly searchTermChange = output<string | undefined>();

    onChange?: (searchTerm: string | undefined) => void;

    private searchTermSubject = new BehaviorSubject<string | undefined>(undefined);
    searchTerm$ = this.searchTermSubject.asObservable();

    constructor() {
        let isInitialRun = true;
        effect(() => {
            const searchTerm = this.searchTerm();
            untracked(() => {
                // An unbound input initially reads as `undefined`; only react to values that were actually passed in.
                if (isInitialRun && searchTerm === undefined) {
                    isInitialRun = false;
                    return;
                }
                isInitialRun = false;
                this.searchTermSubject.next(searchTerm);
                this.onSearchTermChange(searchTerm);
            });
        });
    }

    onSearchTermChange(searchTerm: string | undefined) {
        if (this.onChange) {
            this.onChange(searchTerm);
        }
        this.searchTermChange.emit(searchTerm);
    }

    writeValue(value: string): void {
        this.searchTermSubject.next(value);
    }

    registerOnChange(fn: (searchTerm: string | undefined) => void): void {
        this.onChange = fn;
    }
    registerOnTouched(_fn: () => void): void {}
}
