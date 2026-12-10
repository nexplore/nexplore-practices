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
 * The label of a `pui-form-field`. It is displayed as placeholder of the control while the field is empty,
 * and above the field otherwise (or always with `alwaysVisible`).
 */
@Directive({
    selector: 'label[puiLabel]',
    host: {
        class: 'pui-label',
        '[attr.for]': 'id()',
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

    protected readonly isHidden = computed(
        () => !this._formFieldComponent.shouldShowLabelAboveField() && !this.alwaysVisible(),
    );

    constructor() {
        const element = this._elementRef.nativeElement;
        const readText = () => this._text.set(element.innerText ?? element.textContent ?? '');

        // Observe both child list and character data, to be sure the change gets triggered (see https://www.quirksmode.org/dom/events/tests/mutation.html)
        const observer = new MutationObserver(readText);
        observer.observe(element, { childList: true, characterData: true, subtree: true });
        inject(DestroyRef).onDestroy(() => observer.disconnect());
        readText();

        effect(() => {
            // An empty label is treated like no label by the placeholder logic
            this._formFieldService.setLabelAsPlaceholder(this.alwaysVisible() ? '' : this._text());
        });
    }
}
