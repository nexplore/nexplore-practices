import type { TemplateRef } from '@angular/core';

export type PuiChoiceTemplate = TemplateRef<{ $implicit: PuiChoice; selected: boolean }>;

export interface PuiChoice {
    id: string;
    label: string;
    description?: string;
    disabled?: boolean;
}

export function updateChoices(current: readonly string[], ids: readonly string[], checked: boolean): string[] {
    if (checked) return [...new Set([...current, ...ids])];
    const removed = new Set(ids);
    return current.filter((id) => !removed.has(id));
}
