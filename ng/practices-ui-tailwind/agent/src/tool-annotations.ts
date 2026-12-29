import type { PuiActionAnnotations } from '@nexplore/practices-ui-tailwind';

export type ToolHints = Omit<PuiActionAnnotations, 'readOnlyHint' | 'consequentialHint'> & {
    readOnlyHint?: never;
    consequentialHint?: never;
};

/** Shared by runtime definitions and static discovery. Only the declared operations determine approval. */
export function toolAnnotations(
    fields: Partial<Record<'read' | 'propose' | 'commit' | 'view' | 'output', unknown>>,
    hints: ToolHints = {}
): PuiActionAnnotations {
    if ('run' in fields) throw new TypeError('Declare a read or proposal handler');
    if ('readOnlyHint' in hints || 'consequentialHint' in hints)
        throw new TypeError('Use read or propose to declare the operation');
    if (fields.read !== undefined) {
        if (fields.propose !== undefined || fields.commit !== undefined || hints.destructiveHint)
            throw new TypeError('A read cannot propose or commit changes');
        if (fields.view && !fields.output) throw new TypeError('A read view needs an output schema');
        return Object.freeze({ readOnlyHint: true, ...hints });
    }
    if (!fields.propose || !fields.commit || !fields.view || fields.output !== undefined)
        throw new TypeError('A proposal needs a review view and a separate commit handler');
    return Object.freeze({ readOnlyHint: false, consequentialHint: true, ...hints });
}
