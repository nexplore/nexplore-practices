import type { FeatureName } from './features';

export const sizes = ['At a glance', 'Scrollable', 'Needs search'] as const;
export const counts = ['One', 'A few', 'Many'] as const;
export const tasks = ['Choose values', 'Change view or filters', 'Compare columns', 'Select adjacent rows'] as const;
export type Size = (typeof sizes)[number];
export type Count = (typeof counts)[number];
export type Task = (typeof tasks)[number];
type Pick = { name: FeatureName; reason: string };

const choices: Record<Size, Record<Count, Pick>> = {
    'At a glance': {
        One: {
            name: 'Radio button group',
            reason: 'All the answers stay visible. People can compare them before choosing one.',
        },
        'A few': {
            name: 'Checkbox group',
            reason: 'Independent choices fit on screen. A popup would add work and hide alternatives.',
        },
        Many: {
            name: 'Checkbox group',
            reason: 'Keep the entire set visible. If people usually check everything, consider a select-all control with clear scope.',
        },
    },
    Scrollable: {
        One: {
            name: 'Select',
            reason: 'A familiar list can use the device picker. If names are unfamiliar, show descriptions or use a searchable combobox.',
        },
        'A few': {
            name: 'Inline selectable list',
            reason: 'People can scan descriptions, select across rows and review picks without reopening a menu.',
        },
        Many: {
            name: 'Bulk selection',
            reason: 'Select matching rows together and remove exceptions. Keep the selection count visible.',
        },
    },
    'Needs search': {
        One: {
            name: 'Combobox',
            reason: 'Type part of a known name and commit one result. Show a secondary label if names repeat.',
        },
        'A few': {
            name: 'Multiselect combobox',
            reason: 'A few known names are quick to find and the chips remain readable. Prefer a filtered list if users need to discover the options.',
        },
        Many: {
            name: 'Bulk selection',
            reason: 'Search once, select the matching set and review it. Repeating a search for every chip hides omissions.',
        },
    },
};

export function recommend(size: Size, count: Count, task: Task): Pick {
    if (task === 'Compare columns')
        return {
            name: 'Native table',
            reason:
                'Keep attributes aligned for comparison. ' +
                (count === 'One'
                    ? 'Allow a single selected row.'
                    : 'Use row checkboxes and make the selection scope explicit.'),
        };
    if (task === 'Select adjacent rows')
        return count === 'One'
            ? {
                  name: 'Native table',
                  reason: 'Choose one row directly. Range selection is unnecessary for a single record.',
              }
            : {
                  name: 'Range selection',
                  reason: 'Select a block in a stable sort order. Keep individual checkboxes available for touch and exceptions.',
              };
    if (task === 'Change view or filters' && size !== 'At a glance' && count !== 'One')
        return {
            name: 'Bulk selection',
            reason: 'Keep a filterable checklist open while refining the results. A long strip of toggles is hard to scan.',
        };
    if (task === 'Change view or filters' && size === 'At a glance') {
        return count === 'One'
            ? {
                  name: 'Segmented control',
                  reason: 'A short set of modes changes the same view immediately. Only one can be active.',
              }
            : {
                  name: 'Toggle group',
                  reason: 'Each filter is reversible and applies immediately. Keep all pressed states in sight.',
              };
    }
    return choices[size][count];
}
