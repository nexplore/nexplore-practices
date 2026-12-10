import { Directive, ElementRef, OnInit, computed, effect, inject, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormFieldService, connectFormField } from '../form-field/form-field.service';

const className =
    'bg-bglight disabled:bg-light-gray w-full border scrollbar-thin border-l-pui-controlinvalidbordersize border-solid pl-6 pr-pui-controlsize text-foreground placeholder:text-dark-gray placeholder-shown:text-dark-gray';
const inputClassNames = 'h-pui-controlsize';
const textAreaClassNames = 'py-pui-4.5 min-h-20';

const validClassNames =
    'border-bordercontrol placeholder-shown:border-bordercontrol-placeholdershown placeholder-shown:border-l placeholder-shown:pl-pui-7.5';
const invalidClassNames = 'border-red placeholder-shown:border-l-pui-controlinvalidbordersize placeholder-shown:pl-6';

/**
 * Connects an `<input>` or `<textarea>` (or, with `puiInputGeneric`, any element) with its `pui-form-field`.
 *
 * Bind the field with the Signal Forms `[formField]` directive: `<input puiInput [formField]="form.name" />`.
 */
@Directive({
    selector: 'input[puiInput], textarea[puiInput], [puiInputGeneric]',
    host: {
        '[class]': 'hostClassName()',
        '[attr.id]': 'fieldId()',
        '[attr.aria-describedby]': 'describedBy()',
        '[attr.required]': 'required() ? "" : null',
        '[attr.placeholder]': 'fieldPlaceholder()',
        '(blur)': 'onBlur()',
    },
})
export class PuiInputDirective implements OnInit {
    private readonly _elementRef = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
    private readonly _formFieldService = inject(FormFieldService);

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    /** Formats the value while typing (e.g. to insert separators). */
    readonly valueFormatter = input<(value: string) => string>();

    readonly id = input<string>();

    readonly placeholder = input<string>();

    protected readonly fieldId = toSignal(this._formFieldService.id$, { requireSync: true });
    protected readonly required = this._formFieldService.requiredSignal;
    private readonly _displayAsInvalid = this._formFieldService.displayAsInvalidSignal;

    /** Displays the label as placeholder, until focused, then switches to the actual placeholder (if defined) */
    protected readonly fieldPlaceholder = toSignal(this._formFieldService.placeholder$);

    protected readonly describedBy = computed(() => {
        const id = this.fieldId();
        return [this.ariaDescribedby(), `${id}-error`, `${id}-description`].filter(Boolean).join(' ');
    });

    private readonly _elementClassName =
        this._elementRef.nativeElement instanceof HTMLTextAreaElement
            ? textAreaClassNames
            : this._elementRef.nativeElement instanceof HTMLInputElement
              ? inputClassNames
              : '';

    protected readonly hostClassName = computed(() =>
        [className, this._elementClassName, this._displayAsInvalid() ? invalidClassNames : validClassNames].join(' '),
    );

    constructor() {
        connectFormField();

        // Formats the value while typing
        effect(() => {
            const value = this._formFieldService.valueSignal();
            if (this.valueFormatter() && typeof value === 'string') {
                untracked(() => this._formatValue(value));
            }
        });

        // Only forwards values that were actually bound, so the form field keeps its generated id / no placeholder otherwise.
        effect(() => {
            const id = this.id();
            if (id !== undefined) this._formFieldService.setId(id);
        });
        effect(() => {
            const placeholder = this.placeholder();
            if (placeholder !== undefined) this._formFieldService.setElementPlaceholder(placeholder);
        });
    }

    ngOnInit() {
        // Forward the bound values synchronously before registering, the effects keep them in sync afterwards.
        const id = this.id();
        if (id !== undefined) this._formFieldService.setId(id);
        const placeholder = this.placeholder();
        if (placeholder !== undefined) this._formFieldService.setElementPlaceholder(placeholder);
    }

    protected onBlur() {
        if (this._elementRef.nativeElement.type !== 'file') {
            this._formFieldService.markAsTouched();
        }
    }

    private _formatValue(value: string) {
        const valueFormatter = this.valueFormatter();
        if (!value || !valueFormatter) {
            return;
        }

        const formattedValue = valueFormatter(value);
        if (value === formattedValue) {
            return;
        }

        const element = this._elementRef.nativeElement;
        const cursorPos = element.selectionStart;
        // Writes the element right away (the form writes it again with the next change detection), so the cursor
        // can be placed now
        element.value = formattedValue;
        this._formFieldService.stateSignal()?.value.set(formattedValue);

        if (cursorPos != null) {
            // Moves the cursor by the number of characters the formatter added before it.
            // Limitation: if the formatter e.g. pads the value, the substring before the cursor is padded as well,
            // so the cursor jumps to the end.
            const substringBeforeCursor = value.substring(0, cursorPos);
            const newCursorPos =
                cursorPos + valueFormatter(substringBeforeCursor).length - substringBeforeCursor.length;
            element.selectionStart = element.selectionEnd = newCursorPos;
        }
    }
}
