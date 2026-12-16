import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectLabel } from '../labels/labels';

export type PuiTextRun = { kind: 'insert' | 'delete' | 'keep'; text: string };
export type PuiDiff = { label?: string } & (
    | { kind: 'value' | 'status' | 'move'; from: string; to: string }
    | { kind: 'add' | 'remove' | 'note'; text: string }
    | { kind: 'text'; runs: readonly PuiTextRun[] }
    | { kind: 'count'; count: number }
);

export type PuiReviewFields<T> = {
    [Key in keyof T]?: { label: string; format?: (value: T[Key]) => string; kind?: 'value' | 'status' };
};

export type PuiFieldChange = { label: string; from: string; to: string };

export function reviewPreview(preview: readonly PuiFieldChange[] | number | string): PuiDiff[] {
    if (typeof preview === 'number') return [{ kind: 'count', count: preview }];
    if (typeof preview === 'string') return [{ kind: 'note', text: preview }];
    return preview.map((field) => ({ kind: 'value', ...field }));
}

export function reviewFields<T extends object>(original: T, proposed: T, fields: PuiReviewFields<T>): PuiDiff[] {
    const changes: PuiDiff[] = [];
    for (const key in fields) {
        if (![fields, original, proposed].every((record) => Object.prototype.hasOwnProperty.call(record, key)))
            continue;
        const field = fields[key];
        if (!field || Object.is(original[key], proposed[key])) continue;
        const format = field.format ?? String;
        changes.push({
            kind: field.kind ?? 'value',
            label: field.label,
            from: format(original[key]),
            to: format(proposed[key]),
        });
    }
    return changes;
}

@Component({
    selector: 'pui-diff',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-diff', '[attr.data-kind]': 'change().kind' },
    template: `
        @let diff = change();
        @if (diff.label) {
            <span class="field">{{ diff.label }}</span>
        }
        <span>
            @switch (diff.kind) {
                @case ('text') {
                    @for (run of diff.runs; track $index) {
                        @switch (run.kind) {
                            @case ('insert') {
                                <ins>{{ run.text }}</ins>
                            }
                            @case ('delete') {
                                <del>{{ run.text }}</del>
                            }
                            @case ('keep') {
                                {{ run.text }}
                            }
                        }
                    }
                }
                @case ('count') {
                    {{
                        label(diff.count === 1 ? 'Practices.Review_one' : 'Practices.Review_count', {
                            count: diff.count,
                        })
                    }}
                }
                @case ('add') {
                    <ins>+ {{ diff.text }}</ins>
                }
                @case ('remove') {
                    <del>− {{ diff.text }}</del>
                }
                @case ('note') {
                    {{ diff.text }}
                }
                @default {
                    <del>{{ diff.from }}</del> → <ins>{{ diff.to }}</ins>
                }
            }
        </span>
    `,
})
export class PuiDiffComponent {
    readonly change = input.required<PuiDiff>();
    protected readonly label = injectLabel();
}
