import { ChangeDetectionStrategy, Component, inject, signal, Type } from '@angular/core';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { NgComponentOutlet } from '@angular/common';
import { toolRoutes } from './generated/tool-routes';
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
        <p>Browse the products or review which ones to publish. Changes stay in this preview.</p>
        <div role="group" aria-label="Preview">
            <button type="button" [attr.aria-pressed]="!publication()" (click)="show(false)">Products</button>
            <button type="button" [attr.aria-pressed]="publication()" (click)="show(true)">Review publication</button>
        </div>
        <section><ng-container [ngComponentOutlet]="view()" /></section>
    `,
})
export class ViewPreview {
    private readonly bridge = inject(FixtureBridge);
    readonly publication = signal(false);
    readonly view = signal<Type<unknown> | null>(null);
    private request = 0;
    constructor() {
        void this.show(false);
    }
    async show(publish: boolean) {
        const request = ++this.request;
        if (this.view() && this.publication() === publish) return;
        const tool = publish ? proposePublication : listInventory;
        const result = await tool.run(this.bridge.toolInput(), {
            signal: new AbortController().signal,
            origin: 'agent-mcp',
        });
        const route = toolRoutes.find((item) => item.path === tool.name);
        if (!route) throw new Error('Missing tool view');
        const view = await route.loadComponent();
        if (request !== this.request) return;
        this.view.set('default' in view ? view.default : view);
        this.bridge.toolResult.set({ structuredContent: result });
        this.publication.set(publish);
    }
}
