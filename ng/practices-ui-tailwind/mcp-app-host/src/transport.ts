import type { JSONRPCMessage, Transport } from '@modelcontextprotocol/client';

/** Bind the SDK to both the exact proxy window and its origin, including after navigation. */
export class SandboxTransport implements Transport {
    onmessage?: Transport['onmessage'];
    onerror?: Transport['onerror'];
    onclose?: Transport['onclose'];
    private active = false;
    constructor(
        private readonly host: Window,
        private readonly frame: Window,
        private readonly origin: string,
        private readonly parse: (data: unknown) => JSONRPCMessage
    ) {}
    private readonly receive = (event: MessageEvent) => {
        if (event.source !== this.frame || event.origin !== this.origin) return;
        try {
            this.onmessage?.(this.parse(event.data));
        } catch {
            this.onerror?.(new Error('Invalid MCP app message'));
        }
    };
    async start() {
        this.host.addEventListener('message', this.receive);
        this.active = true;
    }
    async send(message: JSONRPCMessage) {
        if (!this.active) throw new Error('Sandbox closed');
        this.frame.postMessage(message, this.origin);
    }
    async close() {
        if (!this.active) return;
        this.active = false;
        this.host.removeEventListener('message', this.receive);
        this.onclose?.();
    }
}

export function sandboxAddress(host: string, value: string) {
    const url = new URL(value, host);
    if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.origin === new URL(host).origin
    )
        throw new TypeError('MCP sandbox requires a separate, credential-free origin');
    return url;
}
