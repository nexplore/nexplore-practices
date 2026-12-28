import { Directive, ElementRef, inject, input, TemplateRef } from '@angular/core';
import { PuiFeedbackController } from './controller';

@Directive({
    selector: 'button[puiFeedbackTrigger]',
    host: {
        class: 'pui-feedback-trigger',
        'data-feedback-ui': '',
        'aria-haspopup': 'dialog',
        '[hidden]': '!controller',
        '[attr.aria-expanded]': "!!controller && controller.phase() !== 'idle'",
        '(click)': 'toggle()',
    },
})
export class PuiFeedbackTriggerDirective {
    readonly controller = inject(PuiFeedbackController, { optional: true });
    readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    toggle() {
        if (this.controller?.anchor === this.element.nativeElement && this.controller.editing()) {
            this.controller.close();
        } else {
            this.controller?.open(this.element.nativeElement);
        }
    }
}
@Directive({ selector: 'button[puiFeedbackPick]', host: { '(click)': 'controller.pick()' } })
export class PuiFeedbackPickDirective {
    readonly controller = inject(PuiFeedbackController);
}
@Directive({ selector: 'button[puiFeedbackSubmit]', host: { '(click)': 'controller.submit()' } })
export class PuiFeedbackSubmitDirective {
    readonly controller = inject(PuiFeedbackController);
}
@Directive({
    selector: 'input[puiFeedbackContextToggle]',
    host: { '[checked]': 'controller.consent()[id()]', '(change)': 'toggle()' },
})
export class PuiFeedbackContextToggleDirective {
    readonly id = input.required<string>({ alias: 'puiFeedbackContextToggle' });
    readonly controller = inject(PuiFeedbackController);
    private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);
    toggle() {
        this.controller.consent.update((items) => ({ ...items, [this.id()]: this.element.nativeElement.checked }));
    }
}
@Directive({ selector: '[puiFeedbackRedact]', host: { 'data-pui-feedback-redact': '' } })
export class PuiFeedbackRedactDirective {}
@Directive({ selector: 'ng-template[puiFeedbackPart]' })
export class PuiFeedbackPartDirective {
    readonly name = input.required<
        'trigger' | 'picker' | 'composer' | 'fields' | 'context' | 'screenshot' | 'review' | 'result' | 'actions'
    >({ alias: 'puiFeedbackPart' });
    readonly template = inject(TemplateRef);
}
