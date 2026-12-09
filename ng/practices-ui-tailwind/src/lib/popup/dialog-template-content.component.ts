import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, Type, input } from '@angular/core';
import { DialogContent } from './action-dialog.types';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-dialog-template-content',
    imports: [NgComponentOutlet, NgTemplateOutlet],
    template: `
        @if (isContentString) {
            {{ content() }}
        } @else {
            @if (templateContent) {
                <ng-container *ngTemplateOutlet="templateContent; context: { $implicit: inputs }" />
            } @else {
                <ng-container *ngComponentOutlet="componentContent; inputs: inputs ?? undefined" />
            }
        }
    `,
})
export class DialogTemplateContentComponent {
    readonly content = input<DialogContent | null>(null);

    /** Inputs of the content component, or the `$implicit` context of the content template */
    readonly contentInputs = input<unknown>(null);

    get inputs(): Record<string, unknown> | null {
        return (this.contentInputs() as Record<string, unknown> | null) ?? null;
    }

    get templateContent(): TemplateRef<unknown> | null {
        const content = this.content();
        return content instanceof TemplateRef ? content : null;
    }

    get componentContent(): Type<unknown> | null {
        const content = this.content();
        return typeof content === 'function' ? (content as Type<unknown>) : null;
    }

    get isContentTemplate() {
        return this.content() instanceof TemplateRef;
    }

    get isContentString() {
        return typeof this.content() === 'string';
    }
}
