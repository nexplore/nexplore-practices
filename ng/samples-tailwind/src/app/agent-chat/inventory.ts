import { computed } from '@angular/core';
import { isPuiChangeSet, PuiChatTool, PuiChatToolSource } from '@nexplore/practices-ui-tailwind';

/** The view receives all diffs. The model only needs the outcome of the proposal step. */
export function inventoryTools(source: PuiChatToolSource): PuiChatToolSource {
    const tools = computed(() =>
        source.tools().map((tool): PuiChatTool => {
            if (tool.name !== 'inventory_publish') return tool;
            return {
                ...tool,
                async execute(input, signal) {
                    const result = await tool.execute(input, signal);
                    if (result.isError) return result;
                    if (!isPuiChangeSet(result.data))
                        return { isError: true, data: 'No publication proposal available.' };
                    return {
                        view: result.view,
                        data:
                            result.data.rows.length +
                            ' draft products proposed for review. Nothing has been published or saved.',
                    };
                },
            };
        })
    );
    return { tools };
}
