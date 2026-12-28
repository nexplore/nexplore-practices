import { afterNextRender, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { feedbackWebp } from './capture';
import { PUI_FEEDBACK_SCREENSHOT, PuiFeedbackResult, PuiFeedbackSink } from './contracts';
import { PuiFeedbackController } from './controller';
import { PuiFeedbackPartDirective, PuiFeedbackTriggerDirective } from './directives';
import { PuiFeedbackComponent } from './flow';
import { provideFeedback } from './providers';

const outcomes: PuiFeedbackResult['status'][] = ['sent', 'handoff', 'copied', 'failed'];
const sinks: PuiFeedbackSink[] = outcomes.map((status) => ({
    id: status,
    labelKey: `Practices.Feedback_${status}`,
    async submit() {
        return { status };
    },
}));
@Component({
    selector: 'pui-feedback-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiFeedbackComponent, PuiFeedbackPartDirective],
    template: `<p>Sample page</p>
        <button type="button">Select an item</button
        ><pui-feedback>
            <ng-template puiFeedbackPart="result" let-flow
                ><p role="status">{{ flow.result()?.status }}</p></ng-template
            >
        </pui-feedback>`,
})
class FeedbackStoryComponent {
    readonly stage = input('');
    private readonly controller = inject(PuiFeedbackController);
    constructor() {
        afterNextRender(() => {
            void this.start();
        });
    }
    async start() {
        const stage = this.stage();
        if (!stage) return;
        this.controller.open();
        this.controller.draft.set({ message: 'The last column is hard to read.', fields: {} });
        if (stage === 'picker') this.controller.pick();
        else if (stage === 'capture') await this.controller.capture();
        else if (stage !== 'consent') {
            if (stage !== 'review') this.controller.sinkId.set(stage);
            await this.controller.review();
            if (stage !== 'review') await this.controller.submit();
        }
    }
}
export default {
    title: 'PUI/Feedback',
    decorators: [
        moduleMetadata({
            imports: [
                FeedbackStoryComponent,
                PuiFeedbackComponent,
                PuiFeedbackTriggerDirective,
                PuiFeedbackPartDirective,
            ],
        }),
        applicationConfig({
            providers: [
                provideFeedback({ enabled: true, host: 'custom', sinks }),
                {
                    provide: PUI_FEEDBACK_SCREENSHOT,
                    useValue: {
                        async capture() {
                            const canvas = document.createElement('canvas');
                            const context = canvas.getContext('2d');
                            if (context) {
                                context.fillStyle = getComputedStyle(document.body).color;
                                context.font = '18px sans-serif';
                                context.fillText('Order reference 1234', 20, 60);
                            }
                            return feedbackWebp(canvas);
                        },
                    },
                },
            ],
        }),
    ],
} satisfies Meta;
function stage(name: string): StoryObj {
    return { render: () => ({ template: `<pui-feedback-example stage="${name}" />` }) };
}
export const Default = stage('');
export const Picker = stage('picker');
export const Consent = stage('consent');
export const Review = stage('review');
export const Blackout = stage('capture');
export const Sent = stage('sent');
export const Handoff = stage('handoff');
export const Copied = stage('copied');
export const Failed = stage('failed');
export const CustomTemplate: StoryObj = {
    render: () => ({
        template: `<pui-feedback><ng-template puiFeedbackPart="trigger"><button type="button" puiFeedbackTrigger>Report a problem</button></ng-template><ng-template puiFeedbackPart="fields"><p>Do not include private details.</p></ng-template></pui-feedback>`,
    }),
};
