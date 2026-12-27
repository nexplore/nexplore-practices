import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import {
    isPuiChangeSet,
    PuiBatchReview,
    PuiBatchReviewComponent,
    PuiAgentOriginDirective,
} from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge, PuiMcpToolDeclined } from '@nexplore/practices-ui-tailwind/mcp-app';
import { z } from 'zod';
import { proposePublication } from './inventory.tool';

const response = z.object({
    results: z.array(z.object({ id: z.string(), status: z.enum(['applied', 'failed']), error: z.string().optional() })),
});

@Component({
    selector: 'app-publication-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiBatchReviewComponent, PuiAgentOriginDirective],
    host: { class: 'grid min-w-0 gap-3' },
    template: `
        <p puiAgentOrigin="agent-mcp">Review the proposed publication. This example changes only a temporary copy.</p>
        @if (state(); as review) {
            @if (finished()) {
                <p role="status">
                    Review complete. {{ review.results().length - review.failed() }} applied,
                    {{ review.failed() }} failed.
                </p>
            } @else {
                @if (declined()) {
                    <p role="status">Request declined. No changes were sent. You can review the selection again.</p>
                }
                <pui-batch-review [review]="review" (done)="finished.set(true)" />
            }
        } @else if (bridge.toolResult()) {
            <p role="alert">This proposal cannot be reviewed.</p>
        }
    `,
})
export class PublicationView {
    protected readonly bridge = inject(PuiMcpAppBridge);
    protected readonly declined = signal(false);
    protected readonly finished = signal(false);
    protected readonly state = signal<PuiBatchReview | undefined>(undefined);

    constructor() {
        // A review owns a request and selection. Replace both when its source changes.
        effect((cleanup) => {
            const dto = this.bridge.toolResult()?.structuredContent;
            const input = proposePublication.input.safeParse(this.bridge.toolInput());
            this.finished.set(false);
            this.declined.set(false);
            if (!isPuiChangeSet(dto) || !input.success) {
                this.state.set(undefined);
                return;
            }
            const review = new PuiBatchReview(dto, async (ids, signal) => {
                this.declined.set(false);
                try {
                    const result = await this.bridge.callTool(
                        proposePublication.name + '.commit',
                        { input: input.data, ids },
                        signal
                    );
                    return response.parse(result.structuredContent).results;
                } catch (error) {
                    if (!(error instanceof PuiMcpToolDeclined)) throw error;
                    if (!signal.aborted) this.declined.set(true);
                    return 'declined';
                }
            });
            this.state.set(review);
            cleanup(() => review.abort());
        });
    }
}
