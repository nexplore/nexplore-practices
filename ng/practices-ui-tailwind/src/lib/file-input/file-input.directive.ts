import {
    DestroyRef,
    Directive,
    ElementRef,
    OnInit,
    computed,
    effect,
    inject,
    input,
    model,
    output,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { FormValueControl } from '@angular/forms/signals';
import { injectLabel } from '../labels/labels';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconComponent } from '../icons/icon.component';

const MARK_TOUCHED_DELAY = 100;

/**
 * A file input inside a `pui-form-field`. The native input is hidden, the form field shows the file name
 * (or the placeholder) and an upload button instead.
 *
 * It is a Signal Forms `FormValueControl<File | null>`. A string value is shown as it is (e.g. the name of a file that
 * was uploaded before).
 *
 * ```html
 * <input puiInput type="file" [formField]="form.attachment" />
 * ```
 */
@Directive({
    selector: 'input[puiInput][type="file"]',
    host: {
        // Hides the native file input content (the default button and label)
        class: 'pui-file-input',
        '(change)': 'onChange()',
        '(click)': 'onClick()',
        '(keydown)': 'onKeydown($event)',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()',
    },
})
export class PuiFileInputDirective implements OnInit, FormValueControl<File | string | null> {
    private readonly _inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _label = injectLabel();
    private readonly _destroyRef = inject(DestroyRef);

    /** The text shown while no file is selected. Defaults to a translated "No file selected". */
    readonly placeholder = input<string>();

    private readonly _placeholder = computed(
        () => this.placeholder() || this._label('Practices.Labels_No_File_Selected'),
    );

    /** The selected file (the value of the field). */
    readonly value = model<File | string | null>(null);

    /** Emits when the file dialog closed or the user left the input, which marks the field as touched. */
    readonly touch = output<void>();

    private _fileDialogIsOpen = false;
    private _destroyed = false;

    constructor() {
        this._destroyRef.onDestroy(() => (this._destroyed = true));

        effect(() => {
            const value = this.value();
            untracked(() => {
                this._formFieldService.updateOverlayText({ text: this._toOverlayText(value) });
                if (!value) {
                    this._inputElement.value = '';
                }
            });
        });
    }

    ngOnInit() {
        this._formFieldService.setIcon({
            component: PuiIconComponent,
            inputs: { name: 'upload' },
            title: this._label('Practices.Labels_Choose_File'),
            fill: true,
            clickable: true,
            invert: true,
        });

        this._formFieldService.setOverlayText({ text: this._toOverlayText(this.value()) });

        this._formFieldService.iconClick$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
            this._inputElement.focus();
            this._inputElement.click();
        });
    }

    protected onChange() {
        this.value.set(this._inputElement.files?.[0] ?? null);
    }

    protected onClick() {
        this._fileDialogIsOpen = true;
    }

    protected onKeydown(ev: KeyboardEvent) {
        if (ev.code === 'Tab' && document.activeElement === this._inputElement) {
            this.touch.emit();
        }
    }

    protected onFocus() {
        this._formFieldService.updateOverlayText({ isFocused: true });

        // Marks the field as touched when the file dialog closes (the input gets the focus back)
        if (this._fileDialogIsOpen) {
            // Delays the validation display while the file input is changing
            setTimeout(() => {
                // The directive may be destroyed meanwhile, emitting on a destroyed output would throw
                if (!this._destroyed) this.touch.emit();
            }, MARK_TOUCHED_DELAY);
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
