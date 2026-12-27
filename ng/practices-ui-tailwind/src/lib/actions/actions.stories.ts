import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiBatchReview, PuiBatchReviewComponent } from '../change-review/batch-review';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiActionDirective, PuiActionRegistry } from './registry';
import { PuiAgentActivityComponent, PuiAgentOriginDirective } from './activity';
import { PuiActionConfirmComponent } from './confirmation';

@Component({
    selector: 'pui-action-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiActionDirective,
        PuiAgentActivityComponent,
        PuiActionConfirmComponent,
        PuiAgentOriginDirective,
        PuiButtonDirective,
    ],
    providers: [PuiActionRegistry],
    template: `<p puiAgentOrigin="agent-webmcp">Draft prepared by the browser assistant.</p>
        <button puiButton puiAction="archive">Archive draft · G A</button>
        <pui-agent-activity /><pui-action-confirm />`,
})
class ActionExample {
    constructor() {
        inject(PuiActionRegistry).register({
            id: 'archive',
            title: 'Archive draft',
            shortcut: 'g a',
            description: 'Move the draft out of your inbox?',
            annotations: { consequentialHint: true },
            run: () => true,
        });
    }
}
export default { title: 'PUI/Actions' } satisfies Meta;
export const ConfirmationAndActivity: StoryObj = {
    render: () => ({ moduleMetadata: { imports: [ActionExample] }, template: '<pui-action-example />' }),
};
export const PartialFailure: StoryObj = {
    render: () => {
        let first = true;
        const review = new PuiBatchReview(
            {
                version: 1,
                summary: 'Publish inventory',
                rows: ['Pencils', 'Pens', 'Notebooks'].map((name) => ({
                    id: name,
                    name,
                    kind: 'update',
                    changes: [{ kind: 'status', from: 'Draft', to: 'Published' }],
                })),
            },
            async (ids) => {
                const fail = first;
                first = false;
                return ids.map((id) => ({ id, status: fail && id === 'Pens' ? 'failed' : 'applied' }));
            }
        );
        return {
            moduleMetadata: { imports: [PuiBatchReviewComponent] },
            props: { review },
            template: '<pui-batch-review [review]="review" />',
        };
    },
};
