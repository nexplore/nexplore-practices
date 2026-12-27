import type { PuiChatEvent, PuiChatRequest } from '@nexplore/practices-ui-tailwind';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';

export const prompts = ['List inventory', 'Review publication', 'Pin Notebook here'] as const;

function* step(request: PuiChatRequest, index: number): Iterable<PuiChatEvent> {
    const last = request.messages[request.messages.length - 1];
    if (last?.role === 'tool') {
        const result = last.isError
            ? 'The request did not complete. You can choose another action.'
            : last.name === 'pin_product'
              ? 'You can see the pinned product above this conversation.'
              : last.name === 'inventory_publish'
                ? 'Open a row to inspect the change. Approve all or select a few. Only the temporary copy changes.'
                : 'Use the filter in the inventory view to narrow the list.';
        yield { type: 'text', text: result };
        return;
    }
    const prompt =
        last?.role === 'user'
            ? last.parts
                  .map((part) => (part.type === 'text' ? part.text : ''))
                  .join(' ')
                  .trim()
            : '';
    const pin = prompt.match(/^pin\s+(.+?)(?:\s+here)?[.!]?$/i);
    const publish = /\b(publish|publication)\b/i.test(prompt);
    const query = prompt.match(/^(?:find|publish|search for)\s+(.+?)\s*[.!]?$/i)?.[1] ?? '';
    if (!pin && !publish && !/\b(list|find|search|stock|inventory|products)\b/i.test(prompt)) {
        yield { type: 'text', text: 'I can list inventory, review publication or pin a product here. Try “Find Ink”.' };
        return;
    }
    const name = pin ? 'pin_product' : publish ? 'inventory_publish' : 'inventory_list';
    if (!request.tools.some((tool) => tool.name === name)) {
        yield { type: 'text', text: 'This action needs the local inventory server. You can still pin a product here.' };
        return;
    }
    yield {
        type: 'tool-call',
        name,
        callId: 'step-' + index,
        input: pin ? { name: pin[1] } : { query: /^(?:all|inventory|all products)$/i.test(query) ? '' : query },
    };
}

export function scriptedInventory() {
    return new PuiScriptedChatModel(step);
}
