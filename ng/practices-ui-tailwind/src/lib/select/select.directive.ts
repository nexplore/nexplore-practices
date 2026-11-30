import { Directive, ElementRef, OnInit, effect, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { DestroyService } from '@nexplore/practices-ui';
import { takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';
import { setHostAttr, setHostClassNames } from '../util/utils';

const className =
    'pui-select bg-bglight disabled:bg-light-gray h-pui-controlsize w-full border border-l-pui-controlinvalidbordersize border-solid pl-6 pr-pui-controlsize text-foreground';
const validClassNames = 'border-bordercontrol';
const invalidClassNames = 'border-red';
const arrowIconClassName = 'flex flex-col justify-center scale-50 transition-transform duration-300 ease-in-out';

/**
 * A native `<select>` inside a `pui-form-field`, for single selection without search.
 *
 * The control and its dropdown are styled with `appearance: base-select` (customizable select, see the "Select"
 * section of `tailwind.css`). Options are plain `<option>` / `<optgroup>` elements and may contain markup.
 *
 * ```html
 * <pui-form-field>
 *     <label puiLabel>Country</label>
 *     <select puiInput formControlName="country">
 *         <option [ngValue]="null"></option>
 *         @for (country of countries; track country.id) {
 *             <option [ngValue]="country.id">{{ country.name }}</option>
 *         }
 *     </select>
 * </pui-form-field>
 * ```
 *
 * For search, multiple selection or items loaded from a server use `pui-combobox`.
 */
@Directive({
    standalone: true,
    selector: 'select[puiInput]',
    providers: [DestroyService],
    host: {
        '[class]': 'className',
        '(blur)': 'onBlur()',
    },
})
export class PuiSelectDirective implements OnInit {
    private _elementRef = inject<ElementRef<HTMLSelectElement>>(ElementRef);
    private _ngControl = inject(NgControl, { self: true });
    private _formFieldService = inject(FormFieldService);
    private _destroy$ = inject(DestroyService);

    readonly className = className;

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    readonly id = input<string>();

    private _forwardedId: string | undefined;

    constructor() {
        effect(() => this._forwardId());
    }

    onBlur() {
        this._formFieldService.markAsTouched();
    }

    ngOnInit() {
        this._forwardId();
        this._formFieldService.registerNgControl(this._ngControl, this._elementRef.nativeElement);
        this._formFieldService.setReadonlyValueFunction(() => this.getReadOnlyValue());
        this._formFieldService.setIcon({ component: PuiIconArrowComponent, className: arrowIconClassName });

        this._formFieldService.id$.pipe(takeUntil(this._destroy$)).subscribe((id) => {
            setHostAttr('id', id, this._elementRef);
            const ids = [this.ariaDescribedby(), `${id}-error`, `${id}-description`].filter(Boolean).join(' ');
            setHostAttr('aria-describedby', ids, this._elementRef);
        });
        this._formFieldService.isRequired$
            .pipe(takeUntil(this._destroy$))
            .subscribe((isRequired) => setHostAttr('required', isRequired, this._elementRef));
        this._formFieldService.displayAsInvalid$.pipe(takeUntil(this._destroy$)).subscribe((displayAsInvalid) => {
            const invalid = !!displayAsInvalid;
            setHostClassNames({ [invalidClassNames]: invalid, [validClassNames]: !invalid }, this._elementRef);
        });
    }

    /** The text of the selected option(s), used for the readonly display of the form field. */
    getReadOnlyValue(): string {
        return Array.from(this._elementRef.nativeElement.selectedOptions)
            .map((option) => option.label || option.textContent?.trim() || '')
            .filter(Boolean)
            .join(', ');
    }

    private _forwardId() {
        const id = this.id();
        if (id !== undefined && id !== this._forwardedId) {
            this._forwardedId = id;
            this._formFieldService.setId(id);
        }
    }
}
