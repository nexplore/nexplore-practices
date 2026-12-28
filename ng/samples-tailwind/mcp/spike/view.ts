import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { App } from '@modelcontextprotocol/ext-apps';

@Component({
    selector: 'app-probe',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<output>{{ result() }}</output>`,
})
export class ProbeComponent {
    readonly result = signal('Connecting');

    constructor() {
        const app = new App({ name: 'Packaging probe', version: '1.0.0' }, {}, { webMcpBridge: false });
        app.ontoolresult = ({ content }) => {
            if (content[0]?.type === 'text') this.result.set(content[0].text);
        };
        void app.connect().catch(() => this.result.set('Connection failed'));
    }
}
