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

const className =
    'z-20 text-xs absolute -top-5 left-6 bg-surface rounded-lg px-1 py-0.5 transition-all duration-200 ease-out';
const invalidClassName = 'text-destructive';
const visibleClassName = 'translate-y-2 opacity-100';
const hiddenClassName = 'translate-y-7 opacity-0';

/**
 * The label of a `pui-form-field`. It is displayed as placeholder of the control while the field is empty,
 * and above the field otherwise (or always with `alwaysVisible`).
 */
@Directive({
    selector: 'label[puiLabel]',
    host: {
        '[attr.for]': 'id()',
        '[class]': 'hostClassName()',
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
    private readonly _displayAsInvalid = toSignal(this._formFieldService.displayAsInvalid$, { initialValue: false });

    protected readonly hostClassName = computed(() => {
        const hidden = !this._formFieldComponent.shouldShowLabelAboveField() && !this.alwaysVisible();
        return [
            className,
            hidden ? hiddenClassName : visibleClassName,
            this._displayAsInvalid() ? invalidClassName : '',
        ].join(' ');
    });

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
