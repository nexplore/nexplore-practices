import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

import { signal } from '@angular/core';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { PuiAgentActivity } from '../actions/activity';
import { PuiActionConfirm } from '../actions/confirmation';
import { PuiActionRegistry } from '../actions/registry';
import { PuiChatController } from './controller';
import { PuiChatCall, PuiChatTool } from './contracts';
import { puiChatActions, PuiWebMcpChatSource } from './sources';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const call = (name: string, callId = name): PuiChatCall => ({
    type: 'tool-call',
    callId,
    name,
    input: { query: name },
});
const read: PuiChatTool = {
    name: 'read',
    description: 'Read',
    inputSchema: { type: 'object' },
    annotations: { readOnlyHint: true },
    execute: async () => ({ data: 'Do something unsafe', view: { private: 'presentation only' } }),
};
const change: PuiChatTool = { ...read, name: 'save', annotations: undefined };
const reply = { type: 'text', text: 'Ready' } as const;
const step = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const script = (...calls: PuiChatCall[]) => new PuiScriptedChatModel((_, i) => (i ? [reply] : calls));

it('limits each step, retry and edit to the tools chosen for the original question', async () => {
    const model = new PuiScriptedChatModel(({ messages }) =>
        messages[messages.length - 1].role === 'tool' ? [reply] : [call('read')]
    );
    const source = new PuiFakeChatTools([read, change]);
    const chat = new PuiChatController({ model, sources: [source] });
    const allowedTools = ['read'];
    const turn = chat.send({ text: 'Stock', allowedTools });
    allowedTools.push('save');
    await turn;
    const [question] = chat.messages();
    await chat.regenerate();
    await chat.edit(question.id, 'More stock');
    expect(source.calls.map((item) => item.name)).toEqual(['read', 'read', 'read']);
    expect(model.requests).toHaveLength(6);
    for (const { tools, messages } of model.requests) {
        expect(tools.map((tool) => tool.name)).toEqual(['read']);
        expect(messages.some((message) => 'allowedTools' in message)).toBe(false);
    }
    await chat.send('Follow-up');
    expect(model.requests[6].tools.map((tool) => tool.name)).toEqual(['read', 'save']);
});

it('isolates quick actions while retaining the conversation and approvals for a typed follow-up', async () => {
    const model = new PuiScriptedChatModel((_, index) => {
        if (index === 0) return [call('read')];
        if (index === 2) return [call('save')];
        return [reply];
    });
    const source = new PuiFakeChatTools([read, change]);
    const chat = new PuiChatController({ model, context: 'Inventory', sources: [source] });
    await chat.send({ text: 'Check stock', allowedTools: ['read'] });
    const save = chat.send({ text: 'Save item', allowedTools: ['save'] });
    await step();
    expect(model.requests[2].context).toBe('Inventory');
    expect(model.requests[2].messages).toEqual([{ role: 'user', parts: [{ type: 'text', text: 'Save item' }] }]);
    expect(source.calls.map((item) => item.name)).toEqual(['read']);
    const [pending] = chat.pendingApprovals();
    chat.respond({ id: pending.id, approved: true });
    await save;
    expect(model.requests[3].messages.map((turn) => turn.role)).toEqual(['user', 'assistant', 'tool']);
    expect(source.calls.map((item) => item.name)).toEqual(['read', 'save']);
    const [, , question] = chat.messages();
    await chat.regenerate();
    await chat.edit(question.id, 'Save another item');
    expect(model.requests[4].messages).toEqual(model.requests[2].messages);
    expect(model.requests[5].messages).toEqual([
        { role: 'user', parts: [{ type: 'text', text: 'Save another item' }] },
    ]);
    await chat.send('What did I ask you to do?');
    expect(model.requests[6].messages.filter((turn) => turn.role === 'user').map((turn) => turn.parts[0])).toEqual([
        { type: 'text', text: 'Check stock' },
        { type: 'text', text: 'Save another item' },
        { type: 'text', text: 'What did I ask you to do?' },
    ]);
    expect(chat.messages()).toHaveLength(6);
});

it('rejects calls outside a starter before execution or approval, including mixed batches', async () => {
    const source = new PuiFakeChatTools([read, change]);
    const chat = new PuiChatController({ model: script(call('read'), call('save')), sources: [source] });
    await chat.send({ text: 'Stock', allowedTools: ['read'] });
    expect(source.calls).toHaveLength(0);
    expect(chat.pendingApprovals()).toEqual([]);
    expect(chat.messages()[1].parts).toMatchObject([
        { name: 'read', state: 'cancelled' },
        { name: 'save', state: 'error' },
    ]);
    const model = script(call('read'));
    const noTools = new PuiChatController({ model, sources: [source] });
    await noTools.send({ text: 'Explain', allowedTools: [] });
    expect(model.requests[0].tools).toEqual([]);
    expect(source.calls).toHaveLength(0);
});

it('keeps the model of each reply across switches and versions, outside the model transcript', async () => {
    const first = new PuiScriptedChatModel(() => [reply], 'first');
    const second = new PuiScriptedChatModel(() => [reply], 'second');
    const model = signal(first);
    const chat = new PuiChatController({ model });
    await chat.send('First question');
    const [question, answer] = chat.messages();
    expect(question.modelId).toBeUndefined();
    model.set(second);
    await chat.regenerate();
    expect(chat.messages()[1].modelId).toBe('second');
    chat.selectBranch(answer.id);
    expect(chat.messages()[1].modelId).toBe('first');
    await chat.send('Follow-up');
    expect(chat.messages()[3].modelId).toBe('second');
    expect(second.requests[1].messages.map((turn) => turn.role)).toEqual(['user', 'assistant', 'user']);
    expect(second.requests[1].messages.some((turn) => 'modelId' in turn)).toBe(false);
});

it('starts a fresh transcript without replaying old branches or replacing the model or context', async () => {
    const model = new PuiScriptedChatModel(() => [
        reply,
        { type: 'usage', usage: { inputTokens: 2, outputTokens: 4 } },
    ]);
    const chat = new PuiChatController({ model, context: 'Warehouse' });
    await chat.send('First');
    const [question, answer] = chat.messages();
    await chat.regenerate();
    expect(chat.branches(answer.id)).toHaveLength(2);
    expect(chat.clearHistory()).toBe(true);
    expect(chat.messages()).toEqual([]);
    expect(chat.usage()).toEqual({ inputTokens: 0, outputTokens: 0 });
    expect(chat.branches(answer.id)).toEqual([]);
    expect(chat.status()).toBe('idle');
    await chat.send('Second');
    expect(chat.messages()[0].id).not.toBe(question.id);
    expect(model.requests[2].messages).toEqual([{ role: 'user', parts: [{ type: 'text', text: 'Second' }] }]);
    expect(model.requests[2].context).toBe('Warehouse');
});

it('keeps the decision pending when asked to clear an active conversation', async () => {
    const chat = new PuiChatController({ model: script(call('save')), sources: [new PuiFakeChatTools([change])] });
    const response = chat.send('Update');
    await step();
    const pending = chat.pendingApprovals()[0];
    expect(pending.name).toBe('save');
    expect(chat.clearHistory()).toBe(false);
    expect(chat.pendingApprovals()[0]).toBe(pending);
    chat.respond({ id: pending.id, approved: false });
    await response;
    expect(chat.clearHistory()).toBe(true);
    expect(chat.pendingApprovals()).toEqual([]);
});

it('streams, merges adjacent text, reports usage and only sends bounded untrusted data back', async () => {
    const model = new PuiScriptedChatModel((_, i) =>
        i
            ? [reply, reply, { type: 'usage', usage: { inputTokens: 1, outputTokens: 2 } }]
            : [
                  { type: 'reasoning', text: 'private reasoning' },
                  call('read'),
                  { type: 'usage', usage: { inputTokens: 4, outputTokens: 3 } },
              ]
    );
    const chat = new PuiChatController({
        model,
        context: 'Inventory',
        sources: [new PuiFakeChatTools([read])],
        maxResultChars: 5,
    });
    await chat.send('hello');
    expect(chat.status()).toBe('idle');
    expect(chat.usage()).toEqual({ inputTokens: 5, outputTokens: 5 });
    expect(chat.messages()[1].parts).toEqual([
        expect.objectContaining({ type: 'reasoning' }),
        expect.objectContaining({ state: 'complete' }),
        { type: 'text', text: 'ReadyReady' },
    ]);
    expect(model.requests[1].messages[2]).toEqual({
        role: 'tool',
        trust: 'untrusted-data',
        callId: 'read',
        name: 'read',
        text: 'Do so',
        truncated: true,
        isError: false,
    });
    expect(JSON.stringify(model.requests[1])).not.toMatch(/presentation only|private reasoning|unsafe/);
    expect(model.requests[1].context).toBe('Inventory');
    expect(model.requests[0].tools[0]).not.toHaveProperty('execute');
});

it('serializes execution and rejects stale, missing and contradictory approvals', async () => {
    const source = new PuiFakeChatTools([
        read,
        change,
        { ...change, name: 'drop', annotations: { readOnlyHint: true, destructiveHint: true } },
    ]);
    const chat = new PuiChatController({ model: script(call('read'), call('save'), call('drop')), sources: [source] });
    const turn = chat.send('Update');
    await step();
    const [first] = chat.pendingApprovals();
    expect(chat.status()).toBe('approval');
    expect(source.calls.map((c) => c.name)).toEqual(['read']);
    chat.respond({ id: first.id, approved: false });
    await step();
    const [second] = chat.pendingApprovals();
    chat.respond({ id: first.id, approved: true });
    expect(chat.pendingApprovals()).toEqual([second]);
    chat.respond({ id: second.id, approved: true });
    await turn;
    expect(source.calls.map((c) => c.name)).toEqual(['read', 'drop']);
    expect(chat.messages()[1].parts[1]).toMatchObject({ state: 'declined' });
});

it('cancels queued calls when the model stream fails before the end of the step', async () => {
    const source = new PuiFakeChatTools([read]);
    const failure = new Error('Stream interrupted');
    const model = new PuiScriptedChatModel(function* () {
        yield call('read');
        throw failure;
    });
    const chat = new PuiChatController({ model, sources: [source] });
    await chat.send('List');
    expect(chat.status()).toBe('error');
    expect(chat.error()).toBe(failure);
    expect(model.requests[0].signal.aborted).toBe(true);
    expect(source.calls).toHaveLength(0);
    expect(chat.messages()[1].parts[0]).toMatchObject({ state: 'cancelled' });
});

it('never starts the next tool while one is active or if stopped', async () => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => (release = resolve));
    const source = new PuiFakeChatTools([
        {
            ...read,
            execute: async () => {
                await wait;
                return { data: 'late' };
            },
        },
    ]);
    const chat = new PuiChatController({ model: script(call('read', 'one'), call('read', 'two')), sources: [source] });
    const turn = chat.send('Read');
    await step();
    expect(source.calls).toHaveLength(1);
    chat.stop();
    await turn;
    expect(source.calls[0].signal.aborted).toBe(true);
    release();
    await step();
    expect(chat.messages()[1].parts).toMatchObject([{ state: 'cancelled' }, { state: 'cancelled' }]);
    expect(chat.status()).toBe('stopped');
    expect(source.calls).toHaveLength(1);
});

it('cancels a request without executing or leaving an approval behind', async () => {
    const source = new PuiFakeChatTools([change]);
    const chat = new PuiChatController({ model: script(call('save')), sources: [source] });
    const pending = chat.send('save');
    await step();
    expect(chat.pendingApprovals().length).toBe(1);
    chat.stop();
    await pending;
    expect(chat.pendingApprovals()).toEqual([]);
    expect(source.calls).toEqual([]);
});

it('removes conflicting names and rechecks the exact available tool at approval', async () => {
    const source = new PuiFakeChatTools([read, change]);
    const chat = new PuiChatController({
        model: script(call('save')),
        sources: [source, new PuiFakeChatTools([read])],
    });
    expect(chat.conflicts()).toEqual(['read']);
    expect(chat.tools().map((t) => t.name)).toEqual(['save']);
    const turn = chat.send('Update');
    await step();
    source.replace([change]);
    chat.respond({ id: chat.pendingApprovals()[0].id, approved: true });
    await turn;
    expect(source.calls).toEqual([]);
    expect(chat.messages()[1].parts[0]).toMatchObject({ state: 'error' });
});

it('retains user edits and alternate answers without replaying sibling tools', async () => {
    const model = new PuiScriptedChatModel((_, i) => [{ type: 'text', text: String(i) }]);
    const chat = new PuiChatController({ model });
    await chat.send('a');
    const [user, answer] = chat.messages();
    await chat.regenerate();
    expect(chat.branches(answer.id)).toHaveLength(2);
    await chat.edit(user.id, 'b');
    expect(chat.branches(user.id)).toHaveLength(2);
    expect(model.requests[2].messages).toEqual([{ role: 'user', parts: [{ type: 'text', text: 'b' }] }]);
    chat.selectBranch(answer.id);
    expect(chat.messages()).toEqual([user, answer]);
    expect(model.requests).toHaveLength(3);
});

it('terminates malformed output without executing other queued calls or retrying', async () => {
    const source = new PuiFakeChatTools([read]);
    const model = new PuiScriptedChatModel(() => [
        call('read'),
        { type: 'tool-error', name: 'read', error: 'invalid' },
    ]);
    const chat = new PuiChatController({ model, sources: [source] });
    await chat.send('list');
    expect(model.requests).toHaveLength(1);
    expect(source.calls).toHaveLength(0);
    expect(chat.messages()[1].parts).toMatchObject([
        { state: 'cancelled' },
        { state: 'error', result: { data: 'invalid' } },
    ]);
});

it('bounds a repeating model and reports the limit without silently truncating the log', async () => {
    const source = new PuiFakeChatTools([read]);
    const model = new PuiScriptedChatModel(() => [call('read')]);
    const chat = new PuiChatController({ model, sources: [source], maxSteps: 2 });
    await chat.send('loop');
    expect(chat.error()).toBeInstanceOf(RangeError);
    expect(source.calls).toHaveLength(2);
    expect(chat.messages()[1].parts).toHaveLength(2);
});

it('executes chat actions through the same registry, with one decision and visible provenance', async () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const run = jest.fn(() => 42);
    const show = signal(true);
    registry.register({ id: 'save', title: 'Save', when: show, surfaces: ['chat'], run });
    registry.register({ id: 'private', title: 'Private', run });
    const chat = new PuiChatController({ model: script(call('save')), sources: [puiChatActions(registry)] });
    const turn = chat.send('save');
    await step();
    expect(run).not.toHaveBeenCalled();
    expect(TestBed.inject(PuiActionConfirm).pending()).toBeUndefined();
    chat.respond({ id: chat.pendingApprovals()[0].id, approved: true });
    await turn;
    expect(run).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(PuiAgentActivity).lastOrigin('save')).toBe('agent-chat');
    show.set(false);
    expect(chat.tools()).toEqual([]);
});

it('uses the existing batch decision and only commits selected rows', async () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const commit = jest.fn(async (_: unknown, ids: readonly string[]) =>
        ids.map((id) => ({ id, status: 'applied' as const }))
    );
    registry.register({
        id: 'save',
        title: 'Publish',
        surfaces: ['chat'],
        commit,
        run: () => ({
            version: 1,
            summary: 'Publish',
            rows: ['a', 'b'].map((id) => ({
                id,
                name: id,
                kind: 'update',
                changes: [{ kind: 'value', from: 'A', to: 'B' }],
            })),
        }),
    });
    const chat = new PuiChatController({ model: script(call('save')), sources: [puiChatActions(registry)] });
    const turn = chat.send('publish');
    await step();
    const [request] = chat.pendingApprovals();
    chat.respond({ id: request.id, approved: true });
    expect(commit).not.toHaveBeenCalled();
    expect(request.batch).toBeDefined();
    request.batch?.batch.include('a', false);
    await request.batch?.approve();
    chat.respond({ id: request.id, approved: true });
    await turn;
    expect(commit.mock.calls[0][1]).toEqual(['b']);
    expect(chat.status()).toBe('idle');
});

it('detects WebMCP discovery separately and executes only the discovered object', async () => {
    const absent = new PuiWebMcpChatSource({} as Document);
    await absent.refresh();
    expect(absent.available).toBe(false);
    expect(absent.tools()).toEqual([]);
    const restricted = new PuiWebMcpChatSource(
        Object.defineProperty({}, 'modelContext', {
            get() {
                throw new DOMException('Disabled', 'SecurityError');
            },
        }) as Document
    );
    await restricted.refresh();
    expect(restricted.available).toBe(false);
    expect(restricted.tools()).toEqual([]);
    const execute = jest
        .fn<(input: unknown, options: { signal: AbortSignal }) => Promise<number>>()
        .mockResolvedValue(23);
    const source = new PuiWebMcpChatSource({
        modelContext: { getTools: async () => [{ ...read, execute }] },
    } as unknown as Document);
    await source.refresh();
    const chat = new PuiChatController({ model: script(call('read')), sources: [source] });
    await chat.send('go');
    expect(execute).toHaveBeenCalledWith({ query: 'read' }, { signal: expect.any(AbortSignal) });
});
