import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

import type { PuiMcpAppView } from '@nexplore/practices-ui-tailwind/chat-mcp';
import { availableHeight, requestedDisplayMode, viewHeight } from './dimensions';
import { PUI_MCP_SANDBOX_URL, PuiMcpAppFrameComponent, PuiMcpViewRequests } from './index';
import { sandboxAddress, SandboxTransport } from './transport';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const origin = 'https://sandbox.example.org';
function setup() {
    const call = jest.fn<PuiMcpAppView['call']>().mockResolvedValue({ content: [] });
    const draft = jest.fn<(text: string) => void>();
    const view: PuiMcpAppView = {
        tool: 'products',
        uri: 'ui://products',
        input: {},
        result: { content: [] },
        appTools: ['products.commit'],
        load: async () => ({ html: '<p>Hi</p>', resourceDomains: [], baseUriDomains: [] }),
        call,
    };
    const lifetime = new AbortController();
    const requests = new PuiMcpViewRequests(view, draft, lifetime.signal);
    const stop = new AbortController();
    return { requests, draft, stop, lifetime, call };
}

it('requires a separate origin and rejects credentials in the sandbox URL', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PUI_MCP_SANDBOX_URL, useValue: '/sandbox.html' }] });
    expect(() => TestBed.createComponent(PuiMcpAppFrameComponent)).toThrow('separate');
    for (const url of ['javascript:bad', 'https://user:password@other.example/', 'https://other.example/view?t=x'])
        expect(() => sandboxAddress('https://example.org', url)).toThrow();
    expect(sandboxAddress('https://example.org', origin + '/proxy').origin).toBe(origin);
});

it('binds transport to the exact source and target origin and removes listeners on close', async () => {
    const postMessage = jest.fn();
    const child = { postMessage } as unknown as Window;
    const receive = jest.fn();
    const transport = new SandboxTransport(window, child, origin, () => ({ jsonrpc: '2.0', method: 'ping' }));
    transport.onmessage = receive;
    await transport.start();
    const send = (from: string, source: Window) =>
        window.dispatchEvent(new MessageEvent('message', { origin: from, source, data: {} }));
    send(origin, window);
    send('null', child);
    send(origin, child);
    expect(receive).toHaveBeenCalledTimes(1);
    await transport.send({ jsonrpc: '2.0', method: 'ping' });
    expect(postMessage).toHaveBeenCalledWith(expect.anything(), origin);
    await transport.close();
    send(origin, child);
    expect(receive).toHaveBeenCalledTimes(1);
});

it('offers only text as a draft and never opens an unconfirmed link', async () => {
    const { requests, draft, stop } = setup();
    expect(
        requests.suggest({ role: 'user', content: [{ type: 'image', data: 'ABC', mimeType: 'image/png' }] })
    ).toEqual({ isError: true });
    expect(draft).not.toHaveBeenCalled();
    requests.suggest({ role: 'user', content: [{ type: 'text', text: 'List books' }] });
    expect(draft).toHaveBeenCalledWith('List books');
    expect(await requests.link('javascript:alert(1)', stop.signal)).toEqual({ isError: true });
    const reply = requests.link('https://example.org/path', stop.signal);
    expect(requests.request()).toMatchObject({ url: 'https://example.org/path' });
    requests.respond({ id: 'other', approved: true });
    expect(requests.request()).toBeDefined();
    requests.respond({ id: requests.request()?.id ?? '', approved: false });
    await expect(reply).resolves.toEqual({ isError: true });
    expect(requests.request()).toBeUndefined();
});

it('confirms the exact JSON payload once and rejects non-JSON messages before presenting them', async () => {
    const { requests, call, stop } = setup();
    const args = { ids: ['a'] };
    const first = requests.call('products.commit', args, stop.signal);
    args.ids.push('b');
    expect(requests.request()).toMatchObject({ input: { ids: ['a'] } });
    requests.respond({ id: requests.request()?.id ?? '', approved: true });
    await first;
    expect(call).toHaveBeenCalledWith('products.commit', { ids: ['a'] }, expect.any(AbortSignal));
    const recursive: Record<string, unknown> = {};
    recursive['nested'] = recursive;
    for (const invalid of [{ number: Infinity }, { time: new Date() }, { ids: [undefined] }, recursive]) {
        expect((await requests.call('products.commit', invalid, stop.signal)).isError).toBe(true);
        expect(requests.request()).toBeUndefined();
    }
    expect(call).toHaveBeenCalledTimes(1);
});

it('identifies pre-execution refusals without converting server failures into refusals', async () => {
    const { requests, call, stop } = setup();
    const first = requests.call('products.commit', { ids: ['a'] }, stop.signal);
    requests.respond({ id: requests.request()?.id ?? '', approved: false });
    expect(await first).toMatchObject({ isError: true, _meta: { 'practices-ui/approval': 'declined' } });
    expect(call).not.toHaveBeenCalled();
    call.mockRejectedValueOnce(new Error('Disconnected'));
    const second = requests.call('products.commit', { ids: ['a'] }, stop.signal);
    requests.respond({ id: requests.request()?.id ?? '', approved: true });
    expect(await second).toEqual({ isError: true, content: [] });
});

it('allows only explicit, once-approved tool requests and releases a pending request on teardown', async () => {
    const { requests, call, stop, lifetime } = setup();
    expect(await requests.call('unknown', {}, stop.signal)).toEqual({ isError: true, content: [] });
    const first = requests.call('products.commit', { ids: ['a'] }, stop.signal);
    expect(call).not.toHaveBeenCalled();
    expect(requests.request()).toMatchObject({ input: { ids: ['a'] }, origin: 'agent-mcp' });
    const second = await requests.call('products.commit', { ids: ['b'] }, stop.signal);
    expect(second.isError).toBe(true);
    requests.respond({ id: requests.request()?.id ?? '', approved: true });
    await first;
    expect(call).toHaveBeenCalledWith('products.commit', { ids: ['a'] }, expect.any(AbortSignal));
    const pending = requests.call('products.commit', { ids: ['c'] }, stop.signal);
    lifetime.abort();
    expect((await pending).isError).toBe(true);
    expect(call).toHaveBeenCalledTimes(1);
    expect(requests.request()).toBeUndefined();
});

it('only lets a view return to the transcript while no approval is pending', () => {
    expect(requestedDisplayMode('fullscreen', false, false)).toBe('inline');
    expect(requestedDisplayMode('inline', true, false)).toBe('inline');
    expect(requestedDisplayMode('inline', true, true)).toBe('fullscreen');
    expect(requestedDisplayMode('pip', true, false)).toBe('fullscreen');
});

it('negotiates the available area independently of a previous resize or a short result', () => {
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    try {
        frame.style.maxHeight = '318.6px';
        frame.height = String(viewHeight(113.4));
        expect(frame.height).toBe('114');
        expect(viewHeight(0)).toBe(48);
        expect(availableHeight(frame)).toBe(318);
        frame.height = String(viewHeight(241.1));
        expect(frame.height).toBe('242');
        expect(availableHeight(frame)).toBe(318);
        frame.style.maxHeight = 'none';
        expect(availableHeight(frame)).toBe(720);
        frame.style.maxHeight = '90%';
        expect(availableHeight(frame)).toBe(720);
        expect(viewHeight(8000)).toBe(720);
    } finally {
        frame.remove();
    }
});

it('suspends a hidden decision and resumes it on request without executing or losing the selection', async () => {
    const { requests, stop, call } = setup();
    const pending = requests.call('products.commit', { ids: ['a'] }, stop.signal);
    const request = requests.request();
    if (!request) throw new Error('Expected a decision');
    expect(requests.presenting()).toBe(true);
    requests.setVisible(false);
    requests.resume();
    expect(requests.presenting()).toBe(false);
    requests.setVisible(true);
    expect(requests.request()).toBe(request);
    expect(requests.presenting()).toBe(false);
    requests.respond({ id: request.id, approved: true });
    await Promise.resolve();
    expect(requests.request()).toBe(request);
    requests.resume();
    expect(requests.presenting()).toBe(true);
    expect(call).not.toHaveBeenCalled();
    requests.respond({ id: request.id, approved: true });
    await pending;
    expect(call).toHaveBeenCalledTimes(1);
    expect(requests.presenting()).toBe(false);
    requests.setVisible(false);
    const link = requests.link('https://example.org/view', stop.signal);
    requests.setVisible(true);
    expect(requests.presenting()).toBe(false);
    stop.abort();
    await link;
    requests.resume();
    expect(requests.presenting()).toBe(false);
    expect(requests.request()).toBeUndefined();
});
