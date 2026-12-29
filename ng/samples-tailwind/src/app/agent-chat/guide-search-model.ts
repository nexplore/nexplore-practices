import type { PuiChatEvent, PuiChatModel, PuiChatRequest } from '@nexplore/practices-ui-tailwind';

const pageQuestions = [
    /\b(?:this|current) page\b/i,
    /^(?:where am i|what page am i on|what(?:['’]s| is) saved|help|what can (?:i|you) do(?: here| in this app)?)$/i,
    /^(?:current )?(?:theme|color mode)$/i,
    /\b(?:theme|color mode) (?:is active|am i using)$/i,
    /^(?:what(?:['’]s| is)|how (?:can|do) i change) (?:the )?(?:current )?(?:theme|colou?r (?:mode|theme))$/i,
];

/** A direct guide search for people who don't want to download a model. No generated replies. */
export class GuideSearchModel implements PuiChatModel {
    readonly id = 'guide';
    readonly capabilities = { tools: true };
    private serial = 0;

    async *stream(request: PuiChatRequest): AsyncIterable<PuiChatEvent> {
        request.signal.throwIfAborted();
        const last = request.messages.at(-1);
        // Tool cards render the results themselves. Never interpret tool text as a request.
        if (last?.role !== 'user') return;
        const question = last.parts
            .map((part) => (part.type === 'text' ? part.text : ''))
            .join(' ')
            .trim();
        const command = question
            .replace(/^please\s+/i, '')
            .replace(/[.?!]+$/, '')
            .trim();
        const open = command.match(/^open\s+(.+)$/i);
        const save = command.match(/^(?:bookmark|save)\s+(.+)$/i);
        const appearance = command.match(
            /^(?:(?:switch|set|change|turn on|enable|use)(?: (?:the )?(?:app|theme|color mode))?(?: to)? )?(dark|light|system) mode$/i
        );
        let name = 'search_components';
        let input: Record<string, string> = { query: command };
        const find = command.match(/^find\s+(.+)$/i);
        if (find) {
            input = { query: find[1] };
        } else if (open) {
            name = 'open_example';
            input = { name: open[1] };
        } else if (save) {
            name = 'save_components';
            input = { query: save[1] };
        } else if (appearance) {
            name = 'set_color_mode';
            input = { mode: appearance[1] };
        } else if (pageQuestions.some((pattern) => pattern.test(command))) {
            name = 'current_page';
            input = {};
        }
        if (!request.tools.some((tool) => tool.name === name)) {
            yield { type: 'text', text: 'Start a new question to use a different guide action.' };
            return;
        }
        yield { type: 'tool-call', name, input, callId: 'guide-' + ++this.serial };
    }
}
