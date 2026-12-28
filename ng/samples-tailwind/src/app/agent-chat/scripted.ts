import type { PuiChatEvent, PuiChatRequest } from '@nexplore/practices-ui-tailwind';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';

export const prompts = ['List inventory', 'Review publication', 'Pin Notebook here'] as const;

function actionSummary(name: string, failed: boolean) {
    if (name === 'pin_product') return failed ? 'I didn’t pin this product.' : 'Pinned above this conversation.';
    if (failed) return 'The request didn’t finish. You can try another action.';
    return name === 'inventory_publish' ? 'Changes stay in this demo.' : 'Use the search box to narrow the list.';
}

function* step(request: PuiChatRequest, index: number): Iterable<PuiChatEvent> {
    const last = request.messages[request.messages.length - 1];
    if (last?.role === 'tool') {
        yield { type: 'text', text: actionSummary(last.name, last.isError) };
        return;
    }
    const prompt =
        last?.role === 'user'
            ? last.parts
                  .map((part) => (part.type === 'text' ? part.text : ''))
                  .join(' ')
                  .trim()
            : '';
    const command = prompt
        .replace(/^please\s+/i, '')
        .replace(/[.!?]+$/, '')
        .trim();
    const pin = command.match(/^pin\s+(.+?)(?:\s+here)?$/i);
    const publish = command.match(/^(?:publish|review publication(?: for)?)(?:\s+(.+))?$/i);
    const find = command.match(/^(?:find|search for|show(?: me)?|list|(?:check )?stock for)\s+(.+)$/i);
    const query = publish?.[1] ?? find?.[1] ?? '';
    if (!pin && !publish && !find && !/\b(list|find|search|stock|inventory|products)\b/i.test(command)) {
        yield {
            type: 'text',
            text: 'Try “Find Ink”, “Publish Planner” or “Pin Notebook”. You can also use Quick actions beside the message box.',
        };
        return;
    }
    const name = pin ? 'pin_product' : publish ? 'inventory_publish' : 'inventory_list';
    if (!request.tools.some((tool) => tool.name === name)) {
        yield { type: 'text', text: 'Inventory is offline. You can still try “Pin Notebook”.' };
        return;
    }
    yield {
        type: 'tool-call',
        name,
        callId: 'step-' + index,
        input: pin
            ? { name: pin[1] }
            : { query: /^(?:all|inventory|stock|(?:all )?products)$/i.test(query) ? '' : query },
    };
}

export function scriptedInventory() {
    return new PuiScriptedChatModel(step);
}
