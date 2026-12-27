import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { PuiActionRegistry, PuiAgentActivityComponent } from '@nexplore/practices-ui-tailwind';
import { providePuiWebMcp, webMcpContext } from './index';

const enabled = signal(false);
@Component({
    selector: 'pui-webmcp-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiAgentActivityComponent],
    template: `<button type="button" [attr.aria-pressed]="enabled()" (click)="toggle()">Allow browser tools</button>
        <p>{{ available ? 'Ask the browser assistant to list products.' : 'This browser does not expose WebMCP.' }}</p>
        <pui-agent-activity />`,
})
class Example {
    readonly available = !!webMcpContext(document);
    readonly enabled = enabled;
    toggle() {
        enabled.update((value) => !value);
    }
    constructor() {
        const remove = inject(PuiActionRegistry).register({
            id: 'list_products',
            title: 'List products',
            surfaces: ['webmcp'],
            annotations: { readOnlyHint: true },
            run: () => ['Pens', 'Paper'],
        });
        inject(DestroyRef).onDestroy(() => {
            remove();
            enabled.set(false);
        });
    }
}
export default {
    title: 'PUI/Actions/WebMCP',
    component: Example,
    decorators: [applicationConfig({ providers: [providePuiWebMcp({ enabled })] })],
} satisfies Meta<Example>;
export const OptIn: StoryObj<Example> = {};
