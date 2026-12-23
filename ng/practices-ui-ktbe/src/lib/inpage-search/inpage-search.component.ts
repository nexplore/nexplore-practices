import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, forwardRef } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { AsyncPipe } from '@angular/common';
import { PuibeIconSearchComponent } from '../icons/icon-search.component';
import { PuibeIconSpinnerComponent } from '../icons/icon-spinner.component';
import { BehaviorSubject } from 'rxjs';

@Component({
    selector: 'puibe-inpage-search',
    standalone: true,
    imports: [AsyncPipe, FormsModule, TranslatePipe, PuibeIconSearchComponent, PuibeIconSpinnerComponent],
    templateUrl: './inpage-search.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuibeInpageSearchComponent),
        },
    ],
})
export class PuibeInpageSearchComponent implements ControlValueAccessor {
    @Input()
    public placeholder?: string;

    @Input()
    public label?: string;

    @Input()
    public pending?: boolean;

    @Input()
    public set searchTerm(searchTerm: string | undefined) {
        this.searchTermSubject.next(searchTerm);
        this.onSearchTermChange(searchTerm);
    }

    @Output()
    public searchTermChange = new EventEmitter<string>();

    public onChange?: (searchTerm: string) => void;

    private searchTermSubject = new BehaviorSubject<string | undefined>(undefined);
    public searchTerm$ = this.searchTermSubject.asObservable();

    public onSearchTermChange(searchTerm: string) {
        if (this.onChange) {
            this.onChange(searchTerm);
        }
        this.searchTermChange.emit(searchTerm);
    }

    public writeValue(value: string): void {
        this.searchTermSubject.next(value);
    }

    public registerOnChange(fn: (searchTerm: string) => void): void {
        this.onChange = fn;
    }
    public registerOnTouched(_fn: () => void): void {}
}
