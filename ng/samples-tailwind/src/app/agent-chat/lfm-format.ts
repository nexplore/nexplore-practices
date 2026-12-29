import type {
    PuiChatCall,
    PuiChatEvent,
    PuiChatRequest,
    PuiChatToolDefinition,
    PuiChatTurn,
} from '@nexplore/practices-ui-tailwind';

export const lfmId = 'LiquidAI/LFM2.5-350M-ONNX';
export const lfmRevision = 'd11593fd9eb408e322667926656598896c2d5ff9';
const start = '<|tool_call_start|>';
const end = '<|tool_call_end|>';
const names = ['search_components', 'open_example', 'current_page', 'save_components', 'set_color_mode'];
const identifier = /^[A-Za-z_][A-Za-z_0-9]*/;

// The ONNX tokenizer inserts each role verbatim. Untrusted data cannot introduce a new role delimiter.
const content = (input: string) => input.replace(/<\|/g, '\\u003c|');
const quote = (value: string) =>
    '"' +
    content(value)
        .replace(/["\\]/g, (match) => '\\' + match)
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r') +
    '"';

function assistantCall(call: PuiChatCall) {
    if (!names.includes(call.name)) return '';
    const args = Object.entries(call.input).map(([key, value]) => {
        if (key.match(identifier)?.[0] !== key || typeof value !== 'string') throw new TypeError('Invalid argument');
        return key + '=' + quote(value);
    });
    return call.name + '(' + args.join(', ') + ')';
}

function message(turn: PuiChatTurn) {
    if (turn.role === 'tool')
        return {
            role: 'tool',
            content: content(
                JSON.stringify({
                    trust: turn.trust,
                    name: turn.name,
                    data: turn.text,
                    isError: turn.isError,
                    truncated: turn.truncated,
                })
            ),
        };
    const text = turn.parts.map((part) => (part.type === 'text' ? content(part.text) : '')).join('');
    if (turn.role === 'user') return { role: 'user', content: text };
    const calls = turn.parts
        .filter((p): p is PuiChatCall => p.type === 'tool-call')
        .map(assistantCall)
        .filter(Boolean);
    return { role: 'assistant', content: (calls.length ? start + '[' + calls.join(', ') + ']' + end : '') + text };
}

/** The guide tools have only flat string arguments. Keep their names and required keys from the
 * registered schemas. The full schemas still validate each call before a tool is invoked. */
function parameters({ properties, required }: PuiChatToolDefinition['inputSchema']) {
    if (!properties || typeof properties !== 'object') return { type: 'object' };
    return {
        type: 'object',
        properties: Object.fromEntries(Object.entries(properties).map(([key, value]) => [key, { type: value.type }])),
        required: required ?? [],
    };
}

export function lfmPrompt({ messages, tools, context }: Pick<PuiChatRequest, 'messages' | 'tools' | 'context'>) {
    return {
        messages: [{ role: 'system', content: context }, ...messages.map(message)],
        tools: tools
            .filter((tool) => names.includes(tool.name))
            .map(({ name, description, inputSchema }) => ({
                name,
                description: content(description),
                parameters: parameters(inputSchema),
            })),
    };
}

/** Only the Python call-list grammar used by these string-argument tools. No expression evaluation. */
class CallList {
    private cursor = 0;
    constructor(
        private readonly source: string,
        private readonly tools: readonly PuiChatToolDefinition[]
    ) {}
    private space() {
        while (this.cursor < this.source.length && /\s/.test(this.source[this.cursor])) this.cursor++;
    }
    private accept(char: string) {
        this.space();
        if (this.source[this.cursor] !== char) return false;
        this.cursor++;
        return true;
    }
    private require(char: string) {
        if (!this.accept(char)) throw new SyntaxError('Expected delimiter');
    }
    private name() {
        this.space();
        const value = this.source.slice(this.cursor).match(identifier)?.[0];
        if (!value) throw new SyntaxError('Expected name');
        this.cursor += value.length;
        return value;
    }
    private string() {
        this.space();
        const marker = this.source[this.cursor++];
        if (marker !== '"' && marker !== "'") throw new SyntaxError('Expected string');
        let result = '';
        while (this.cursor < this.source.length) {
            const char = this.source[this.cursor++];
            if (char === marker) return result;
            if (char === '\\') {
                const escape = this.source[this.cursor++];
                if (escape === 'n') result += '\n';
                else if (escape === 't') result += '\t';
                else if (escape === 'r') result += '\r';
                else if (escape === marker || escape === '\\' || escape === "'" || escape === '"') result += escape;
                else throw new SyntaxError('Invalid escape');
            } else {
                if (char === '\n' || char === '\r') throw new SyntaxError('Invalid literal');
                result += char;
            }
        }
        throw new SyntaxError('Unterminated string');
    }
    read(nextId: () => string) {
        const calls: PuiChatCall[] = [];
        this.require('[');
        do {
            const name = this.name();
            const tool = this.tools.find((item) => item.name === name);
            if (!tool || !names.includes(name)) throw new SyntaxError('Unknown tool');
            const key = name === 'open_example' ? 'name' : name === 'set_color_mode' ? 'mode' : 'query';
            const input: Record<string, string> = {};
            this.require('(');
            if (!this.accept(')')) {
                if (name === 'current_page' || this.name() !== key) throw new SyntaxError('Unknown argument');
                this.require('=');
                input[key] = this.string();
                if (input[key].length > (key === 'name' ? 100 : key === 'mode' ? 16 : 240))
                    throw new SyntaxError('Invalid argument');
                this.require(')');
            }
            if (name !== 'current_page' && !input[key]?.trim()) throw new SyntaxError('Missing argument');
            calls.push({ type: 'tool-call', name, input, callId: nextId() });
        } while (this.accept(','));
        this.require(']');
        this.space();
        if (this.cursor !== this.source.length) throw new SyntaxError('Unexpected content');
        return calls;
    }
}

/** Stream prose. Hold a call list until the complete assistant boundary has been validated. */
export class LfmOutput {
    private buffer = '';
    constructor(
        private readonly tools: readonly PuiChatToolDefinition[],
        private readonly nextId: () => string
    ) {}
    write(chunk: string): PuiChatEvent[] {
        this.buffer += chunk;
        const marker = this.buffer.indexOf('<|');
        const split = marker >= 0 ? marker : this.buffer.endsWith('<') ? this.buffer.length - 1 : this.buffer.length;
        const text = this.buffer.slice(0, split);
        this.buffer = this.buffer.slice(split);
        return text ? [{ type: 'text', text }] : [];
    }
    finish(): PuiChatEvent[] {
        const value = this.buffer.replace(/<\|(?:im_end|endoftext)\|>\s*$/, '');
        if (!value) return [];
        if (!value.startsWith('<|')) return [{ type: 'text', text: value }];
        const close = value.indexOf(end);
        try {
            if (!value.startsWith(start) || close < start.length) throw new SyntaxError('Missing marker');
            const body = value.slice(start.length, close);
            const tail = value.slice(close + end.length);
            if (body.includes('<|') || tail.includes('<|')) throw new SyntaxError('Unexpected marker');
            const calls = new CallList(body, this.tools).read(this.nextId);
            return tail.trim() ? [...calls, { type: 'text', text: tail }] : calls;
        } catch {
            return [
                { type: 'tool-error', name: 'LFM2.5-350M', error: 'Incomplete or unsupported tool call. Nothing ran.' },
            ];
        }
    }
}
