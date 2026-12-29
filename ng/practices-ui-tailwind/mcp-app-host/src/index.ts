import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    forwardRef,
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
    PUI_CHAT_TOOL_VIEW,
    PuiChatToolView,
    PuiAgentOriginDirective,
    PuiSheetComponent,
} from '@nexplore/practices-ui-tailwind';
import type { PuiMcpAppView } from '@nexplore/practices-ui-tailwind/chat-mcp';
import { mcpHostVariables } from '@nexplore/practices-ui-tailwind/mcp-app';
import { availableHeight, requestedDisplayMode, viewHeight } from './dimensions';
import { PuiMcpViewRequests } from './requests';
import { SandboxTransport, sandboxAddress } from './transport';

export { PuiMcpViewRequests } from './requests';

export const PUI_MCP_SANDBOX_URL = new InjectionToken<string>('PUI_MCP_SANDBOX_URL');

function hostContext(el: HTMLElement, frame: HTMLIFrameElement, expanded: boolean): McpUiHostContext {
    const style = getComputedStyle(el);
    const root = el.ownerDocument.documentElement;
    const dark = root.dataset['theme'] === 'dark' || style.colorScheme === 'dark';
    return {
        theme: dark ? 'dark' : 'light',
        locale: root.lang || navigator.language,
        displayMode: expanded ? 'fullscreen' : 'inline',
        containerDimensions: { width: el.clientWidth, maxHeight: availableHeight(frame) },
        availableDisplayModes: expanded ? ['inline', 'fullscreen'] : ['inline'],
        styles: { variables: mcpHostVariables(style) },
    };
}

@Component({
    selector: 'pui-mcp-app-frame',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: PUI_CHAT_TOOL_VIEW, useExisting: forwardRef(() => PuiMcpAppFrameComponent) }],
    imports: [PuiButtonDirective, PuiChatApprovalComponent, PuiAgentOriginDirective, PuiSheetComponent],
    host: {
        class: 'pui-mcp-app-frame',
        '[attr.data-status]': 'status()',
        '[attr.data-expanded]': 'expanded() || null',
    },
    template: `
        @if (status() === 'loading') {
            <p role="status">{{ label('Practices.Chat_viewLoading') }}</p>
        }
        @if (status() === 'error') {
            <p role="alert">{{ label('Practices.Chat_viewError') }}</p>
        }
        <pui-sheet
            #surface
            class="pui-mcp-surface"
            titleKey="Practices.Chat_view"
            side="bottom"
            [open]="true"
            [inline]="!expanded()"
            (openChange)="!$event && restoreInline(surface)"
        >
            <div
                #mount
                role="group"
                tabindex="-1"
                [attr.aria-label]="label('Practices.Chat_view')"
                [attr.inert]="suspended() ? '' : null"
            ></div>
        </pui-sheet>
        @if (requests()?.request(); as request) {
            @if (suspended()) {
                <div class="pui-mcp-resume">
                    <span role="status">{{ label('Practices.Chat_approval') }}</span>
                    <button
                        puiButton
                        size="small"
                        variant="primary"
                        type="button"
                        aria-haspopup="dialog"
                        (click)="requests()?.resume()"
                    >
                        {{ label('Practices.Chat_resume') }}
                    </button>
                </div>
            }
            <pui-sheet
                side="auto"
                titleKey="Practices.Chat_review"
                [open]="!!requests()?.presenting()"
                (openChange)="!$event && requests()?.respond({ id: request.id, approved: false })"
            >
                @if ('url' in request) {
                    <aside class="pui-mcp-view-request">
                        <strong role="alert">{{ label('Practices.Chat_linkRequest') }}</strong>
                        <p>{{ request.url }}</p>
                        <footer>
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
                        </footer>
                    </aside>
                } @else {
                    <aside class="pui-mcp-view-request">
                        <span puiAgentOrigin="agent-mcp">{{ label('Practices.Agent_agent-mcp') }}</span>
                        <pui-chat-approval [request]="request" (decision)="requests()?.respond($event)" />
                    </aside>
                }
            </pui-sheet>
        }
    `,
})
export class PuiMcpAppFrameComponent implements PuiChatToolView {
    readonly view = input.required<PuiMcpAppView>();
    readonly draft = output<string>();
    private readonly doc = inject(DOCUMENT);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly sandbox = sandboxAddress(this.doc.location.href, inject(PUI_MCP_SANDBOX_URL));
    private readonly mount = viewChild.required<ElementRef<HTMLElement>>('mount');
    protected readonly label = injectLabel();
    protected readonly requests = signal<PuiMcpViewRequests | undefined>(undefined);
    private readonly state = signal<'loading' | 'ready' | 'error'>('loading');
    readonly status = this.state.asReadonly();
    private readonly visible = signal(false);
    protected readonly suspended = computed(() => !!this.requests()?.request() && !this.requests()?.presenting());
    readonly canExpand = computed(
        () => this.status() === 'ready' && this.visible() && (!this.requests()?.request() || this.expanded())
    );
    private readonly enlarged = signal(false);
    readonly expanded = this.enlarged.asReadonly();

    /** Give the same sandbox more room without reloading the resource or replaying the tool. */
    expand() {
        if (this.canExpand() && !this.requests()?.request()) this.enlarged.set(true);
    }

    protected restoreInline(surface: PuiSheetComponent) {
        this.enlarged.set(false);
        // Dismissing the modal returns its content to the inline sheet.
        surface.open.set(true);
    }

    constructor() {
        let deciding = false;
        afterRenderEffect(() => {
            const pending = !!this.requests()?.request();
            if (deciding && !pending && this.visible() && this.doc.activeElement === this.doc.body) {
                this.mount().nativeElement.focus({ preventScroll: true });
            }
            deciding = pending;
        });
        afterRenderEffect((cleanup) => {
            const container = this.mount().nativeElement;
            const view = this.view();
            const stop = new AbortController();
            const requests = new PuiMcpViewRequests(view, (text) => this.draft.emit(text), stop.signal);
            this.requests.set(requests);
            this.enlarged.set(false);
            this.state.set('loading');
            const fail = () => {
                if (stop.signal.aborted) return;
                stop.abort();
                this.enlarged.set(false);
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
        requests.setVisible(container.clientWidth > 0);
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
        // A null SDK client disables automatic forwarding. The view has only the capabilities below.
        const bridge: AppBridge = new AppBridge(
            null,
            { name: 'Chat host', version: '1.0.0' },
            { openLinks: {}, message: { text: {} }, serverTools: {}, sandbox: { csp } },
            { hostContext: hostContext(container, frame, this.expanded()) }
        );
        const update = () => {
            if (signal.aborted) return;
            // A retained, hidden conversation must not leave a modal blocking another page.
            // Keep pending requests intact until their host is visible again.
            const visible = container.clientWidth > 0;
            this.visible.set(visible);
            requests.setVisible(visible);
            if (visible) bridge.setHostContext(hostContext(container, frame, this.expanded()));
            else this.enlarged.set(false);
        };
        const size = new ResizeObserver(update);
        size.observe(container);
        host.addEventListener('resize', update, { signal });
        const theme = new MutationObserver(update);
        theme.observe(this.element.nativeElement, { attributes: true, attributeFilter: ['data-expanded'] });
        theme.observe(this.doc.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'style', 'data-theme', 'lang'],
        });
        theme.observe(this.doc.head, { attributes: true, attributeFilter: ['media'], subtree: true });
        signal.addEventListener(
            'abort',
            () => {
                size.disconnect();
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
            if (typeof height === 'number' && Number.isFinite(height)) frame.height = String(viewHeight(height));
        };
        bridge.onrequestdisplaymode = async ({ mode }) => {
            const blocked = signal.aborted || !this.visible() || !!requests.request();
            const accepted = requestedDisplayMode(mode, this.expanded(), blocked);
            if (!blocked && accepted === 'inline') this.enlarged.set(false);
            return { mode: accepted };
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
