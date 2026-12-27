import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiMcpAppBridge, PuiMcpToolDeclined } from '@nexplore/practices-ui-tailwind/mcp-app';
import { PublicationView } from './publication-view';
import { proposePublication } from './inventory.tool';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('leaves the selection available when the host declines before sending', async () => {
    const controller = new AbortController();
    const toolInput = signal({ query: 'Ink' });
    const proposal = await proposePublication.run(toolInput(), { signal: controller.signal, origin: 'agent-mcp' });
    const callTool = jest.fn<() => Promise<unknown>>().mockRejectedValue(new PuiMcpToolDeclined());
    TestBed.configureTestingModule({
        providers: [
            {
                provide: PuiMcpAppBridge,
                useValue: { toolInput, toolResult: signal({ structuredContent: proposal }), callTool },
            },
        ],
    });
    const fixture = TestBed.createComponent(PublicationView);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const approve = host.querySelector<HTMLButtonElement>('pui-change-set footer button:last-child');
    approve?.click();
    await fixture.whenStable();
    expect(host.textContent).toContain('Request declined');
    expect(host.textContent).toContain('1 of 1 selected');
    expect(approve?.disabled).toBe(false);
    expect(callTool).toHaveBeenCalledTimes(1);
});

it('shows a delivered proposal, waits for a click and cancels the previous review when its input changes', async () => {
    const toolInput = signal({ query: '' });
    const toolResult = signal<{ structuredContent: unknown } | undefined>(undefined);
    const callTool = jest.fn<(_name: string, _args: unknown, _signal: AbortSignal) => Promise<unknown>>(async () => ({
        structuredContent: { results: [{ id: 'item-01', status: 'applied' }] },
    }));
    TestBed.configureTestingModule({
        providers: [{ provide: PuiMcpAppBridge, useValue: { toolInput, toolResult, callTool } }],
    });
    const fixture = TestBed.createComponent(PublicationView);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(host.querySelector('pui-change-set')).toBeNull();
    const proposal = await proposePublication.run(toolInput(), {
        signal: new AbortController().signal,
        origin: 'agent-mcp',
    });
    toolResult.set({ structuredContent: proposal });
    fixture.detectChanges();
    expect(host.querySelectorAll('pui-change-item')).toHaveLength(24);
    expect(callTool).not.toHaveBeenCalled();
    host.querySelector<HTMLButtonElement>('pui-change-set footer button:last-child')?.click();
    expect(callTool).toHaveBeenCalledWith(
        'inventory_publish.commit',
        { input: { query: '' }, ids: proposal.rows.map((row) => row.id) },
        expect.anything()
    );
    const request = callTool.mock.calls[0][2];
    toolInput.set({ query: 'pen' });
    toolResult.set(undefined);
    fixture.detectChanges();
    expect(request.aborted).toBe(true);
    expect(host.querySelector('pui-change-set')).toBeNull();
    toolResult.set({ structuredContent: { version: 2 } });
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('cannot be reviewed');
    expect(callTool).toHaveBeenCalledTimes(1);
});
