import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiMcpAppBridge, PuiToolPrefillDirective } from './index';

@Component({
    selector: 'pui-prefill-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField, PuiToolPrefillDirective],
    providers: [{ provide: PuiMcpAppBridge, useFactory: () => ({ toolInput: signal({ query: 'Notebooks' }) }) }],
    template:
        '<label>Product <input [formField]="fields.query" puiToolPrefill="query" /></label><p>Edit the suggestion to remove the agent highlight.</p>',
})
class Example {
    readonly fields = form(signal({ query: '' }));
}
export default { title: 'PUI/MCP app', component: Example } satisfies Meta<Example>;
export const Prefill: StoryObj<Example> = {};
