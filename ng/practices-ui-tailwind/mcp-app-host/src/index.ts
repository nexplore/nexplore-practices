import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    ElementRef,
    inject,
    InjectionToken,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import type { AppBridge, McpUiHostContext } from '@modelcontextprotocol/ext-apps/app-bridge';
import {
    injectLabel,
    PuiButtonDirective,
    PuiChatApprovalComponent,
    PuiAgentOriginDirective,
    PuiSheetComponent,
} from '@nexplore/practices-ui-tailwind';
import type { PuiMcpAppView } from '@nexplore/practices-ui-tailwind/chat-mcp';
import { mcpHostVariables } from '@nexplore/practices-ui-tailwind/mcp-app';
import { PuiMcpViewRequests } from './requests';
import { SandboxTransport, sandboxAddress } from './transport';

export { PuiMcpViewRequests } from './requests';

export const PUI_MCP_SANDBOX_URL = new InjectionToken<string>('PUI_MCP_SANDBOX_URL');

function hostContext(el: HTMLElement): McpUiHostContext {
    const style = getComputedStyle(el);
    const root = el.ownerDocument.documentElement;
    const dark = root.dataset['theme'] === 'dark' || style.colorScheme === 'dark';
    return {
        theme: dark ? 'dark' : 'light',
        locale: root.lang || navigator.language,
        displayMode: 'inline',
        availableDisplayModes: ['inline'],
        styles: { variables: mcpHostVariables(style) },
    };
}

@Component({
    selector: 'pui-mcp-app-frame',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective, PuiChatApprovalComponent, PuiAgentOriginDirective, PuiSheetComponent],
    host: { class: 'pui-mcp-app-frame', '[attr.data-status]': 'status()' },
    template: `
        @if (status() === 'loading') {
            <p role="status">{{ label('Practices.Chat_viewLoading') }}</p>
        }
        @if (status() === 'error') {
            <p role="alert">{{ label('Practices.Chat_viewError') }}</p>
        }
        <div #mount></div>
        @if (requests()?.request(); as request) {
            <pui-sheet
                side="auto"
                titleKey="Practices.Chat_view"
                [open]="true"
                (openChange)="!$event && requests()?.respond({ id: request.id, approved: false })"
            >
                @if ('url' in request) {
                    <aside class="pui-mcp-view-request">
                        <strong role="alert">{{ label('Practices.Chat_linkRequest') }}</strong>
                        <p>{{ request.url }}</p>
                        <button puiButton (click)="requests()?.respond({ id: request.id, approved: false })">
                            {{ label('Practices.Chat_deny') }}
                        </button>
                        <a
                            puiButton
                            variant="primary"
                            rel="noopener noreferrer"
                            target="_blank"
                            [href]="request.url"
                            (click)="requests()?.respond({ id: request.id, approved: true })"
                            >{{ label('Practices.Chat_linkOpen') }}</a
                        >
                    </aside>
                } @else {
                    <aside class="pui-mcp-view-request">
                        <strong puiAgentOrigin="agent-mcp">{{
                            label('Practices.Chat_viewAction', { name: request.name })
                        }}</strong>
                        <pui-chat-approval [request]="request" (decision)="requests()?.respond($event)" />
                    </aside>
                }
            </pui-sheet>
        }
    `,
})
export class PuiMcpAppFrameComponent {
    readonly view = input.required<PuiMcpAppView>();
    readonly draft = output<string>();
    private readonly doc = inject(DOCUMENT);
    private readonly sandbox = sandboxAddress(this.doc.location.href, inject(PUI_MCP_SANDBOX_URL));
    private readonly mount = viewChild.required<ElementRef<HTMLElement>>('mount');
    protected readonly label = injectLabel();
    protected readonly requests = signal<PuiMcpViewRequests | undefined>(undefined);
    private readonly state = signal<'loading' | 'ready' | 'error'>('loading');
    readonly status = this.state.asReadonly();

    constructor() {
        afterRenderEffect((cleanup) => {
            const container = this.mount().nativeElement;
            const view = this.view();
            const stop = new AbortController();
            const requests = new PuiMcpViewRequests(view, (text) => this.draft.emit(text), stop.signal);
            this.requests.set(requests);
            this.state.set('loading');
            const fail = () => {
                if (stop.signal.aborted) return;
                stop.abort();
                this.state.set('error');
            };
            const timeout = setTimeout(fail, 30000);
            stop.signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
            cleanup(() => stop.abort());
            void this.start(container, view, requests, stop.signal, fail, () => {
                if (stop.signal.aborted) return;
                clearTimeout(timeout);
                this.state.set('ready');
            }).catch(fail);
        });
    }
    private async start(
        container: HTMLElement,
        view: PuiMcpAppView,
        requests: PuiMcpViewRequests,
        signal: AbortSignal,
        fail: () => void,
        ready: () => void
    ) {
        const resource = await view.load(signal);
        const { AppBridge } = await import('@modelcontextprotocol/ext-apps/app-bridge');
        const { parseJSONRPCMessage } = await import('@modelcontextprotocol/client');
        signal.throwIfAborted();
        const host = this.doc.defaultView;
        if (!host) throw new Error('No window for MCP host');
        const origin = host.location.origin;
        const csp = {
            resourceDomains: resource.resourceDomains.filter((value) => value === origin),
            baseUriDomains: resource.baseUriDomains.filter((value) => value === origin),
        };
        // A null SDK client disables automatic forwarding. The view has only the capabilities below.
        const bridge: AppBridge = new AppBridge(
            null,
            { name: 'Chat host', version: '1.0.0' },
            { openLinks: {}, message: { text: {} }, serverTools: {}, sandbox: { csp } },
            { hostContext: hostContext(container) }
        );
        const frame = this.doc.createElement('iframe');
        frame.title = this.label('Practices.Chat_view');
        frame.referrerPolicy = 'origin';
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        frame.setAttribute(
            'allow',
            "camera 'none'; microphone 'none'; geolocation 'none'; clipboard-write 'none'; clipboard-read 'none'"
        );
        frame.addEventListener('error', fail, { signal });
        frame.src = this.sandbox.href;
        container.replaceChildren(frame);
        const theme = new MutationObserver(() => bridge.setHostContext(hostContext(container)));
        theme.observe(this.doc.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'style', 'data-theme', 'lang'],
        });
        theme.observe(this.doc.head, { attributes: true, attributeFilter: ['media'], subtree: true });
        signal.addEventListener(
            'abort',
            () => {
                theme.disconnect();
                frame.remove();
                void bridge.close();
            },
            { once: true }
        );
        let provided = false;
        let started = false;
        bridge.onsandboxready = () => {
            if (provided || signal.aborted) return;
            provided = true;
            void bridge.sendSandboxResourceReady({ html: resource.html, csp }).catch(fail);
        };
        bridge.oninitialized = () => {
            if (!provided || started || signal.aborted) return;
            started = true;
            void bridge
                .sendToolInput({ arguments: view.input })
                .then(() => bridge.sendToolResult(view.result))
                .then(ready, fail);
        };
        bridge.onsizechange = ({ height }) => {
            if (typeof height === 'number' && Number.isFinite(height))
                frame.height = String(Math.max(160, Math.min(720, Math.ceil(height))));
        };
        bridge.onopenlink = ({ url }, { mcpReq }) => requests.link(url, mcpReq.signal);
        bridge.onmessage = (message) => Promise.resolve(requests.suggest(message));
        bridge.oncalltool = ({ name, arguments: args }, { mcpReq }) => requests.call(name, args ?? {}, mcpReq.signal);
        bridge.onerror = fail;
        bridge.onclose = fail;
        if (!frame.contentWindow) throw new Error('Sandbox window unavailable');
        await bridge.connect(new SandboxTransport(host, frame.contentWindow, this.sandbox.origin, parseJSONRPCMessage));
        signal.throwIfAborted();
    }
}
