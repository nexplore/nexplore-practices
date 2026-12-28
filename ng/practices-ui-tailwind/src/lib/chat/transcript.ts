import type {
    PuiChatCall,
    PuiChatContent,
    PuiChatPart,
    PuiChatToolData,
    PuiChatText,
    PuiChatToolPart,
    PuiChatTurn,
    PuiChatUsage,
} from './contracts';

export function addUsage(a?: PuiChatUsage, b?: PuiChatUsage): PuiChatUsage {
    return {
        inputTokens: (a?.inputTokens ?? 0) + (b?.inputTokens ?? 0),
        outputTokens: (a?.outputTokens ?? 0) + (b?.outputTokens ?? 0),
    };
}

export function appendContent(parts: readonly PuiChatPart[], part: PuiChatContent): readonly PuiChatPart[] {
    const last = parts[parts.length - 1];
    if ((part.type === 'text' || part.type === 'reasoning') && last?.type === part.type)
        return [...parts.slice(0, -1), { ...part, text: last.text + part.text }];
    return [...parts, part];
}

export function dataText(value: unknown, indentation?: number) {
    if (typeof value === 'string') return value;
    try {
        return JSON.stringify(value, null, indentation) ?? '';
    } catch {
        return '';
    }
}

function resultForModel(part: PuiChatToolPart, limit: number): PuiChatToolData {
    const text = dataText(part.result?.data ?? part.state);
    return {
        role: 'tool',
        trust: 'untrusted-data',
        name: part.name,
        callId: part.callId,
        isError: part.state !== 'complete',
        text: text.slice(0, limit),
        truncated: text.length > limit,
    };
}

/** Keep parallel calls in a single assistant turn and each response in its own tool role. */
export function assistantTurns(parts: readonly PuiChatPart[], limit: number): PuiChatTurn[] {
    const calls: PuiChatCall[] = [];
    const results: PuiChatToolData[] = [];
    const text: PuiChatText[] = [];
    for (const part of parts) {
        if (part.type === 'text') text.push(part);
        if (part.type === 'tool-call' && part.result && part.state !== 'cancelled') {
            calls.push({ type: 'tool-call', name: part.name, input: part.input, callId: part.callId });
            results.push(resultForModel(part, limit));
        }
    }
    return text.length || calls.length ? [{ role: 'assistant', parts: [...text, ...calls] }, ...results] : [];
}

/** Capture only finite JSON values. Hold the exact arguments shown to the person until their decision. */
export function snapshotPuiToolInput(input: unknown): Record<string, unknown> | undefined {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return;
    // JSON has no object references. Reject cycles and shared subtrees from structured-clone messages.
    const seen = new WeakSet<object>();
    function copy(value: unknown, depth: number): unknown {
        if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value))
            return value;
        if (depth > 32 || typeof value !== 'object' || seen.has(value)) throw new TypeError('Invalid argument');
        seen.add(value);
        if (Array.isArray(value)) {
            if (Object.keys(value).length !== value.length) throw new TypeError('Invalid array');
            return Object.freeze(Array.from(value, (item) => copy(item, depth + 1)));
        }
        const prototype = Object.getPrototypeOf(value);
        if (prototype !== null && prototype !== Object.prototype) throw new TypeError('Invalid argument');
        return Object.freeze(
            Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item, depth + 1)]))
        );
    }
    try {
        return copy(input, 0) as Record<string, unknown>;
    } catch {
        return undefined;
    }
}
