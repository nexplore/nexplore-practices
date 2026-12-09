import { Directive, ElementRef, OnInit, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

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
    selector: 'select[puiInput]',
    host: {
        '[class]': 'hostClassName()',
        '[attr.id]': 'fieldId()',
        '[attr.aria-describedby]': 'describedBy()',
        '[attr.required]': 'required() ? "" : null',
        '(blur)': 'onBlur()',
    },
})
export class PuiSelectDirective implements OnInit {
    private readonly _elementRef = inject<ElementRef<HTMLSelectElement>>(ElementRef);
    private readonly _ngControl = inject(NgControl, { self: true });
    private readonly _formFieldService = inject(FormFieldService);

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    readonly id = input<string>();

    protected readonly fieldId = toSignal(this._formFieldService.id$, { requireSync: true });
    protected readonly required = toSignal(this._formFieldService.isRequired$, { initialValue: false });
    private readonly _displayAsInvalid = toSignal(this._formFieldService.displayAsInvalid$, { initialValue: false });

    protected readonly describedBy = computed(() => {
        const id = this.fieldId();
        return [this.ariaDescribedby(), `${id}-error`, `${id}-description`].filter(Boolean).join(' ');
    });

    protected readonly hostClassName = computed(
        () => `${className} ${this._displayAsInvalid() ? invalidClassNames : validClassNames}`,
    );

    constructor() {
        // Only forwards a bound id, so the form field keeps its generated id otherwise.
        effect(() => {
            const id = this.id();
            if (id !== undefined) this._formFieldService.setId(id);
        });
    }

    ngOnInit() {
        const id = this.id();
        if (id !== undefined) this._formFieldService.setId(id);
        this._formFieldService.registerNgControl(this._ngControl, this._elementRef.nativeElement);
        this._formFieldService.setReadonlyValueFunction(() => this.getReadOnlyValue());
        this._formFieldService.setIcon({ component: PuiIconArrowComponent, className: arrowIconClassName });
    }

    /** The text of the selected option(s), used for the readonly display of the form field. */
    getReadOnlyValue(): string {
        return Array.from(this._elementRef.nativeElement.selectedOptions)
            .map((option) => option.label || option.textContent?.trim() || '')
            .filter(Boolean)
            .join(', ');
    }

    protected onBlur() {
        this._formFieldService.markAsTouched();
    }
}
