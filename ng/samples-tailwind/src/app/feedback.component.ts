import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
    feedbackModelContext,
    PuiButtonDirective,
    PuiFeedbackController,
    PuiFeedbackRedactDirective,
    PuiFeedbackTriggerDirective,
} from '@nexplore/practices-ui-tailwind';
import { lastPreview, webMcpEnabled } from './feedback';

@Component({
    selector: 'app-feedback',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiFeedbackTriggerDirective, PuiFeedbackRedactDirective, PuiButtonDirective],
    template: ` <section class="grid max-w-xl gap-4">
        <h2>Feedback</h2>
        <p>Write a note and open a GitHub draft. Nothing is posted until you submit it on GitHub.</p>
        <div class="flex flex-wrap gap-2">
            <button type="button" puiButton variant="primary" puiFeedbackTrigger>Give feedback</button>
            <button type="button" class="text-primary underline" (click)="review()">Preview a report</button>
        </div>
        <details>
            <summary class="cursor-pointer">What can I include?</summary>
            <p>
                Choose Pick an area, then select an element or drag a region. Review the local preview and check
                Include screenshot to attach it. Page details controls which extra information is included.
            </p>
            <p puiFeedbackRedact>This line is excluded from screenshots and element descriptions.</p>
            <p>Cover private details before including a screenshot. Paste the image into the GitHub draft.</p>
            <p>
                Copy the text, download the report with attachments or choose the local preview to try a custom
                destination.
            </p>
        </details>
        @if (preview()) {
            <output puiFeedbackRedact>{{ preview() }}</output>
        }
        @if (supported) {
            <label
                ><input type="checkbox" [checked]="enabled()" (change)="enabled.set(!enabled())" /> Allow WebMCP drafts
                and reviewed context for this visit</label
            >
        }
    </section>`,
})
export class FeedbackExampleComponent {
    readonly enabled = webMcpEnabled;
    readonly supported = !!feedbackModelContext();
    readonly preview = lastPreview;
    private readonly feedback = inject(PuiFeedbackController, { optional: true });
    review() {
        if (!this.feedback) return;
        this.feedback.open();
        this.feedback.sinkId.set('preview');
        this.feedback.draft.set({ message: 'Previewing the feedback example.', fields: {} });
    }
}
