import { ChangeDetectionStrategy, Component, inject, signal, Type } from '@angular/core';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { NgComponentOutlet } from '@angular/common';
import { toolRoutes } from './generated/tool-routes';
import { searchComponents } from './guide.tool';
import { listInventory, proposePublication } from './inventory.tool';

/** Preview the same views without opening a transport or copying the host application into a frame. */
class FixtureBridge {
    readonly toolInput = signal({ query: '' });
    readonly toolResult = signal<{ structuredContent: unknown } | undefined>(undefined);
    async callTool(name: string, args: { input: { query: string }; ids: string[] }, signal: AbortSignal) {
        if (name !== proposePublication.name + '.commit') throw new Error('Unknown tool');
        return {
            structuredContent: {
                results: await proposePublication.commit(args.input, args.ids, { signal, origin: 'agent-mcp' }),
            },
        };
    }
}
@Component({
    selector: 'app-view-preview',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgComponentOutlet],
    providers: [FixtureBridge, { provide: PuiMcpAppBridge, useExisting: FixtureBridge }],
    host: { class: 'agent-preview' },
    styleUrl: './view-preview.css',
    template: `
        <p>Inspect the guide view used in chat or try the separate inventory examples.</p>
        <div role="group" aria-label="Preview">
            @for (preview of previews; track preview.tool.name) {
                <button type="button" [attr.aria-pressed]="selected() === preview.tool.name" (click)="show(preview)">
                    {{ preview.label }}
                </button>
            }
        </div>
        <section><ng-container [ngComponentOutlet]="view()" /></section>
    `,
})
export class ViewPreview {
    private readonly bridge = inject(FixtureBridge);
    readonly previews = [
        { tool: searchComponents, label: 'Component guide', query: 'Select vs Combobox' },
        { tool: listInventory, label: 'Products', query: '' },
        { tool: proposePublication, label: 'Review publication', query: '' },
    ];
    readonly selected = signal('');
    readonly view = signal<Type<unknown> | null>(null);
    private request = 0;
    constructor() {
        void this.show(this.previews[0]);
    }
    async show({ tool, query }: (typeof this.previews)[number]) {
        const request = ++this.request;
        if (this.view() && this.selected() === tool.name) return;
        const input = { query };
        const result = await tool.run(input, {
            signal: new AbortController().signal,
            origin: 'agent-mcp',
        });
        const route = toolRoutes.find((item) => item.path === tool.name);
        if (!route) throw new Error('Missing tool view');
        const view = await route.loadComponent();
        if (request !== this.request) return;
        this.view.set('default' in view ? view.default : view);
        this.bridge.toolResult.set({ structuredContent: result });
        this.selected.set(tool.name);
        this.bridge.toolInput.set(input);
    }
}
