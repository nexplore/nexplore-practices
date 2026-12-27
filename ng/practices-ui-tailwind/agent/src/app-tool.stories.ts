import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import { Meta, StoryObj } from '@storybook/angular';
import {
    PuiActionDirective,
    PuiActionRegistry,
    PuiAgentActivityComponent,
    PuiButtonDirective,
} from '@nexplore/practices-ui-tailwind';
import { appToolAction } from './index';
import { findProduct } from './stories/product.tool';

@Component({
    selector: 'pui-tool-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField, PuiButtonDirective, PuiActionDirective, PuiAgentActivityComponent],
    providers: [PuiActionRegistry],
    template: `
        <label>Product name <input [formField]="fields.query" /></label>
        <button puiButton puiAction="product_find" [disabled]="fields().invalid()">Find products</button>
        <output>{{ results().join(', ') }}</output>
        <pui-agent-activity />
    `,
})
class Example {
    readonly fields = form(signal({ query: 'pen' }), (path) => validateStandardSchema(path, findProduct.input));
    readonly results = signal<string[]>([]);
    constructor() {
        const action = appToolAction(findProduct, () => this.fields().value());
        const remove = inject(PuiActionRegistry).register({
            ...action,
            run: async (input, context) => {
                const items = await findProduct.run(input as { query: string }, context);
                this.results.set(items);
                return items;
            },
        });
        inject(DestroyRef).onDestroy(remove);
    }
}

export default { title: 'PUI/Actions/App tool', component: Example } satisfies Meta<Example>;
export const SharedValidation: StoryObj<Example> = {};
