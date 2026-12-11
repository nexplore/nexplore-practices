import {
    DestroyRef,
    Directive,
    ElementRef,
    booleanAttribute,
    computed,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PuiFormFieldComponent } from './form-field.component';
import { FormFieldService } from './form-field.service';

/**
 * The label of a `pui-form-field`.
 *
 * In `'stacked'` placement (the default) it is always rendered above the control.
 * In `'floating'` placement it acts as the control placeholder while empty and floats above the border once
 * filled (or always with `alwaysVisible`).
 */
@Directive({
    selector: 'label[puiLabel]',
    host: {
        class: 'pui-label',
        '[attr.for]': 'id()',
        '[attr.data-placement]': "isFloating() ? 'floating' : 'stacked'",
        '[attr.data-state]': "isHidden() ? 'hidden' : 'visible'",
        '[attr.data-invalid]': "_displayAsInvalid() ? 'true' : null",
    },
})
export class PuiLabelDirective {
    private readonly _elementRef = inject<ElementRef<HTMLLabelElement>>(ElementRef);
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _formFieldComponent = inject(PuiFormFieldComponent);

    readonly alwaysVisible = input(false, { transform: booleanAttribute });

    private readonly _text = signal('');

    /** The current text of the label. */
    readonly text = this._text.asReadonly();

    protected readonly id = toSignal(this._formFieldService.id$, { requireSync: true });
    protected readonly _displayAsInvalid = toSignal(this._formFieldService.displayAsInvalid$, { initialValue: false });
    protected readonly isFloating = computed(
        () => this._formFieldComponent.effectiveLabelPlacement() === 'floating',
    );

    protected readonly isHidden = computed(
        () => this.isFloating() && !this._formFieldComponent.shouldShowLabelAboveField() && !this.alwaysVisible(),
    );

    constructor() {
        const element = this._elementRef.nativeElement;
        const readText = () => this._text.set(element.innerText ?? element.textContent ?? '');

        // Observe both child list and character data so dynamic label text stays synchronized
        const observer = new MutationObserver(readText);
        observer.observe(element, { childList: true, characterData: true, subtree: true });
        inject(DestroyRef).onDestroy(() => observer.disconnect());
        readText();

        effect(() => {
            // Only floating labels act as control placeholder while empty
            this._formFieldService.setLabelAsPlaceholder(
                this.isFloating() && !this.alwaysVisible() ? this._text() : '',
            );
        });
    }
}
