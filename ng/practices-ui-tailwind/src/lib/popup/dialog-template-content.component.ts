import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, TemplateRef, Type } from '@angular/core';
import { DialogContent } from './action-dialog.types';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-dialog-template-content',
    imports: [NgComponentOutlet, NgTemplateOutlet],
    template: `
        @if (isContentString()) {
            {{ content() }}
        } @else if (templateContent(); as template) {
            <ng-container *ngTemplateOutlet="template; context: { $implicit: inputs() }" />
        } @else {
            <ng-container *ngComponentOutlet="componentContent(); inputs: inputs() ?? undefined" />
        }
    `,
    host: { class: 'pui-dialog-template-content' },
})
export class DialogTemplateContentComponent {
    readonly content = input<DialogContent | null>(null);

    /** Inputs of the content component, or the `$implicit` context of the content template */
    readonly contentInputs = input<unknown>(null);

    protected readonly inputs = computed(() => (this.contentInputs() as Record<string, unknown> | null) ?? null);

    protected readonly isContentString = computed(() => typeof this.content() === 'string');

    protected readonly templateContent = computed(() => {
        const content = this.content();
        return content instanceof TemplateRef ? content : null;
    });

    protected readonly componentContent = computed(() => {
        const content = this.content();
        return typeof content === 'function' ? (content as Type<unknown>) : null;
    });
}
