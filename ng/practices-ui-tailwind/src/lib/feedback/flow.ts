import { NgTemplateOutlet } from '@angular/common';
import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    effect,
    ElementRef,
    inject,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiFeedbackController } from './controller';
import {
    PuiFeedbackContextToggleDirective,
    PuiFeedbackPartDirective,
    PuiFeedbackPickDirective,
    PuiFeedbackSubmitDirective,
    PuiFeedbackTriggerDirective,
} from './directives';
import { PuiFeedbackPickerComponent } from './picker';
import { PuiFeedbackScreenshotComponent } from './screenshot';

@Component({
    selector: 'pui-feedback-context',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-feedback-context' },
    imports: [PuiFeedbackContextToggleDirective],
    template: `
        @for (source of controller.sources; track source.id) {
            @if (source.id !== 'element' || controller.selected()) {
                <label
                    ><input type="checkbox" [puiFeedbackContextToggle]="source.id" />
                    {{ label(source.labelKey) }}</label
                >
                @if (controller.consent()[source.id]) {
                    <small>{{ controller.redact(source.preview()) }}</small>
                }
            }
        }
    `,
})
export class PuiFeedbackContextComponent {
    readonly controller = inject(PuiFeedbackController);
    readonly label = injectLabel();
}

@Component({
    selector: 'pui-feedback',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-feedback', 'data-feedback-ui': '' },
    imports: [
        NgTemplateOutlet,
        FormField,
        PuiButtonDirective,
        PuiIconComponent,
        PuiSheetComponent,
        PuiFeedbackContextComponent,
        PuiFeedbackTriggerDirective,
        PuiFeedbackPickDirective,
        PuiFeedbackSubmitDirective,
        PuiFeedbackPickerComponent,
        PuiFeedbackScreenshotComponent,
    ],
    templateUrl: './flow.html',
})
export class PuiFeedbackComponent {
    readonly controller = inject(PuiFeedbackController, { optional: true });
    readonly label = injectLabel();
    readonly slots = contentChildren(PuiFeedbackPartDirective);
    private readonly image = viewChild(PuiFeedbackScreenshotComponent);
    private readonly note = viewChild<ElementRef<HTMLTextAreaElement>>('note');
    readonly notice = signal('');
    readonly selection = computed(() => {
        const target = this.controller?.target();
        if (!target) return '';
        const rect = target instanceof Element ? target.getBoundingClientRect() : target;
        const size = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;
        return target instanceof Element ? `${target.localName} · ${size}` : size;
    });
    part(name: string) {
        return this.slots().find((slot) => slot.name() === name)?.template;
    }
    readonly included = computed(() =>
        this.controller?.sources
            .filter((source) => this.controller?.consent()[source.id])
            .map((source) => this.label(source.labelKey))
            .join(', '),
    );
    constructor() {
        effect(() => {
            const flow = this.controller;
            if (!flow || flow.phase() !== 'done' || this.part('result')) return;
            const result = flow.result();
            if (!result || result.messageKey === 'Practices.Feedback_manual') return;
            this.notice.set(this.label(result.messageKey ?? `Practices.Feedback_${result.status}`));
            untracked(() => flow.close());
        });
        effect((cleanup) => {
            if (!this.notice()) return;
            const timer = setTimeout(() => this.notice.set(''), 5000);
            cleanup(() => clearTimeout(timer));
        });
        afterRenderEffect(() => {
            const note = this.note()?.nativeElement;
            if (note) queueMicrotask(() => note.focus({ preventScroll: true }));
        });
        effect((cleanup) => {
            const flow = this.controller;
            if (!flow?.editing() || flow.capturing()) return;
            const message = flow.draft().message;
            flow.sinkId();
            flow.consent();
            flow.screenshotConsent();
            flow.screenshot();
            const editor = this.image();
            editor?.boxes();
            untracked(() => flow.invalidate());
            if (!message.trim()) return;
            const timer = setTimeout(() => {
                void flow.review(editor ? () => editor.apply() : undefined);
            }, 120);
            cleanup(() => clearTimeout(timer));
        });
    }
}
