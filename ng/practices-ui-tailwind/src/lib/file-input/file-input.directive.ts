import { DestroyRef, Directive, ElementRef, OnInit, computed, forwardRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconUploadComponent } from '../icons/icon-upload.component';

const MARK_TOUCHED_DELAY = 100;

/**
 * A file input inside a `pui-form-field`. The native input is hidden, the form field shows the file name
 * (or the placeholder) and an upload button instead.
 */
@Directive({
    selector: 'input[puiInput][type="file"]',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuiFileInputDirective),
        },
    ],
    host: {
        // Hides the native file input content (the default button and label)
        class: 'opacity-0',
        '(change)': 'onChange()',
        '(click)': 'onClick()',
        '(keydown)': 'onKeydown($event)',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()',
    },
})
export class PuiFileInputDirective implements OnInit, ControlValueAccessor {
    private readonly _inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _translate = inject(TranslateService);
    private readonly _destroyRef = inject(DestroyRef);

    /** The text shown while no file is selected. Defaults to a translated "No file selected". */
    readonly placeholder = input<string>();

    private readonly _placeholder = computed(
        () => this.placeholder() || this._translate.instant('Practices.Labels_No_File_Selected'),
    );

    private _fileDialogIsOpen = false;
    private _value: File | string | null = null;
    private _onChange: (file: File | undefined) => void = () => {};

    ngOnInit() {
        this._formFieldService.setIcon({
            component: PuiIconUploadComponent,
            fill: true,
            clickable: true,
            invert: true,
        });

        // writeValue may already have run before ngOnInit, so keep its value instead of always showing the placeholder.
        this._formFieldService.setOverlayText({ text: this._toOverlayText(this._value) });

        this._formFieldService.value$
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((value: File | string | null) => {
                this._formFieldService.updateOverlayText({ text: this._toOverlayText(value) });
            });

        this._formFieldService.iconClick$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
            this._inputElement.focus();
            this._inputElement.click();
        });
    }

    writeValue(value: File | string | null): void {
        this._value = value;
        this._formFieldService.updateOverlayText({ text: this._toOverlayText(value) });
        if (!value) {
            this._inputElement.value = '';
        }
    }

    registerOnChange(fn: (file: File | undefined) => void): void {
        this._onChange = fn;
    }

    registerOnTouched(_: () => void): void {}

    setDisabledState(isDisabled: boolean): void {
        this._inputElement.disabled = isDisabled;
    }

    protected onChange() {
        this._onChange(this._inputElement.files?.[0]);
    }

    protected onClick() {
        this._fileDialogIsOpen = true;
    }

    protected onKeydown(ev: KeyboardEvent) {
        if (ev.code === 'Tab' && document.activeElement === this._inputElement) {
            this._formFieldService.markAsTouched();
        }
    }

    protected onFocus() {
        this._formFieldService.updateOverlayText({ isFocused: true });

        // Marks the field as touched when the file dialog closes (the input gets the focus back)
        if (this._fileDialogIsOpen) {
            // Delays the validation display while the file input is changing
            setTimeout(() => this._formFieldService.markAsTouched(), MARK_TOUCHED_DELAY);
            this._fileDialogIsOpen = false;
        }
    }

    protected onBlur() {
        this._formFieldService.updateOverlayText({ isFocused: false });
    }

    /**
     * Text shown in the field: a string value as is, a file by its name, and the placeholder when empty.
     * Without the fallback a reset (e.g. `form.reset()`) would leave the field without any visible text.
     */
    private _toOverlayText(value: File | string | null | undefined): string {
        const text = typeof value === 'string' ? value : value?.name;
        return text || this._placeholder();
    }
}
