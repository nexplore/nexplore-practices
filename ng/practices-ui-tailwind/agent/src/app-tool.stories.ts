import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import { Meta, StoryObj } from '@storybook/angular';
import {
    PuiActionDirective,
    PuiActionRegistry,
    PuiAgentActivityComponent,
    PuiButtonDirective,
} from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { appToolAction, validateToolValue } from './index';
import { findProduct } from './stories/product.tool';

class PreviewBridge {
    readonly toolInput = signal<Parameters<typeof findProduct.run>[0]>({ query: '' });
    readonly toolResult = signal<{ structuredContent: Awaited<ReturnType<typeof findProduct.run>> } | undefined>(
        undefined
    );
}

@Component({
    selector: 'pui-tool-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField, NgComponentOutlet, PuiButtonDirective, PuiActionDirective, PuiAgentActivityComponent],
    providers: [PuiActionRegistry, PreviewBridge, { provide: PuiMcpAppBridge, useExisting: PreviewBridge }],
    template: `
        <label>Product name <input [formField]="fields.query" /></label>
        <button puiButton puiAction="product_find" [disabled]="fields().invalid()">Find products</button>
        <ng-container [ngComponentOutlet]="view()" />
        <pui-agent-activity />
    `,
})
class Example {
    readonly fields = form(signal({ query: 'pen' }), (path) => validateStandardSchema(path, findProduct.input));
    readonly view = signal<Awaited<ReturnType<typeof findProduct.view>> | null>(null);
    constructor() {
        const bridge = inject(PreviewBridge);
        const action = appToolAction(findProduct, () => this.fields().value());
        const remove = inject(PuiActionRegistry).register({
            ...action,
            run: async (input, context) => {
                const query = await validateToolValue(action.input, input);
                const result = await action.run(query, context);
                this.view.set(await findProduct.view());
                bridge.toolInput.set(query);
                bridge.toolResult.set({ structuredContent: result });
                return result;
            },
        });
        inject(DestroyRef).onDestroy(remove);
    }
}

export default { title: 'PUI/Actions/App tool', component: Example } satisfies Meta<Example>;
export const SharedValidation: StoryObj<Example> = {};
