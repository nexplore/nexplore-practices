import { ChangeDetectionStrategy, Component, computed, inject, Injector, signal } from '@angular/core';
import { form, FormField, maxLength, pattern, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
    PuiButtonDirective,
    PuiChangeItemComponent,
    PuiChangeSetComponent,
    PuiCheckboxComponent,
    PuiDiff,
    PuiDraft,
    PuiDraftBatch,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiReviewFields,
    PuiSheetComponent,
    reviewFields,
} from '@nexplore/practices-ui-tailwind';
import { features } from './features';

interface Shortcut {
    label: string;
    pinned: boolean;
}

const fields: PuiReviewFields<Shortcut> = {
    label: { label: 'Title' },
    pinned: { label: 'Position', kind: 'status', format: (pinned) => (pinned ? 'Pinned' : 'Regular') },
};

const proposals: PuiDraft<Shortcut>[] = [
    {
        id: 'Grid table',
        kind: 'update',
        original: { label: 'Tables', pinned: false },
        proposed: { label: 'Grid table', pinned: true },
    },
    { id: 'Signal Forms', kind: 'add', proposed: { label: 'Signal Forms', pinned: false } },
    { id: 'Native table', kind: 'remove', original: { label: 'Native table', pinned: false } },
];

function excerpts(item: PuiDraft<Shortcut>): PuiDiff[] {
    switch (item.kind) {
        case 'update':
            return reviewFields(item.original, item.proposed, fields);
        case 'add':
            return [
                { kind: 'add', text: item.proposed.label },
                { kind: 'note', text: item.proposed.pinned ? 'Pinned' : 'Regular' },
            ];
        case 'remove':
            return [
                { kind: 'remove', text: item.original.label },
                { kind: 'note', text: 'Only the shortcut is removed. The example stays available.' },
            ];
    }
}

@Component({
    selector: 'app-bulk-review-demo',
    imports: [
        RouterLink,
        FormField,
        PuiButtonDirective,
        PuiChangeItemComponent,
        PuiChangeSetComponent,
        PuiSheetComponent,
        PuiCheckboxComponent,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'grid min-w-0 gap-stack-gap' },
    template: `
        @if (applied(); as links) {
            <h2 class="m-0 text-lg" role="status">Shortcuts updated</h2>
            @for (link of links; track link.route) {
                <a
                    class="flex min-h-touch-min items-center gap-stack-gap text-primary underline"
                    [routerLink]="link.route"
                >
                    {{ link.label }}
                    @if (link.pinned) {
                        <small> Pinned</small>
                    }
                </a>
            }
            <button puiButton class="justify-self-start" (click)="reset()">Reset example</button>
        } @else {
            <p class="m-0 text-sm text-muted-foreground">
                Choose shortcuts for this local preview. Removals are off by default.
            </p>
            <pui-change-set heading="Guide shortcuts">
                <span slot="summary" class="text-sm font-normal text-muted-foreground" role="status"
                    >{{ batch().selected().length }} of {{ rows().length }} selected</span
                >
                @for (row of rows(); track row.id) {
                    <pui-change-item
                        [name]="row.id"
                        [kind]="row.kind"
                        [changes]="row.changes"
                        [expanded]="$first"
                        [included]="batch().includes(row.id)"
                        (includedChange)="batch().include(row.id, !!$event)"
                        [action]="row.kind === 'remove' ? undefined : { label: 'Edit ' + row.id }"
                        (activate)="edit(row.id)"
                    />
                }
                <button slot="actions" puiButton (click)="reset()">Reset</button>
                <button
                    slot="actions"
                    puiButton
                    [variant]="removing() ? 'danger-primary' : 'primary'"
                    [disabled]="!batch().selected().length"
                    (click)="apply()"
                >
                    {{ removing() ? 'Apply & remove' : 'Apply selected' }}
                </button>
            </pui-change-set>
        }
        <pui-sheet
            side="auto"
            [open]="!!editor()"
            (openChange)="!$event && cancel()"
            [titleKey]="'Edit ' + (editor()?.id ?? 'shortcut')"
        >
            @if (editor(); as draft) {
                <form class="grid gap-stack-gap" (submit)="$event.preventDefault(); update()">
                    <pui-form-field>
                        <label puiLabel>Shortcut title</label>
                        <input puiInput [formField]="draft.fields.label" />
                    </pui-form-field>
                    <pui-checkbox label="Pin to the top" [formField]="draft.fields.pinned" />
                </form>
            }
            <button slot="actions" type="button" puiButton (click)="cancel()">Cancel</button>
            <button
                slot="actions"
                type="button"
                puiButton
                variant="primary"
                [disabled]="!editor()?.fields().valid()"
                (click)="update()"
            >
                Update draft
            </button>
        </pui-sheet>
    `,
})
export class BulkReviewDemo {
    private readonly _injector = inject(Injector);
    readonly batch = signal(new PuiDraftBatch(proposals));
    readonly rows = computed(() =>
        this.batch()
            .items()
            .map((item) => ({ ...item, changes: excerpts(item) })),
    );
    readonly removing = computed(() =>
        this.batch()
            .selected()
            .some((item) => item.kind === 'remove'),
    );
    readonly applied = signal<(Shortcut & { route: string })[] | null>(null);
    readonly editor = signal<ReturnType<BulkReviewDemo['openEditor']> | null>(null);

    private openEditor(id: string) {
        const session = this.batch().edit(id);
        const controls = form(
            session.model,
            (path) => {
                required(path.label, { message: 'Enter a shortcut title.' });
                pattern(path.label, /\S/, { message: 'Enter a shortcut title.' });
                maxLength(path.label, 48, { message: 'Use at most 48 characters.' });
            },
            { injector: this._injector },
        );
        return { id, session, fields: controls };
    }

    edit(id: string) {
        this.editor.set(this.openEditor(id));
    }

    cancel() {
        this.editor()?.session.cancel();
        this.editor.set(null);
    }

    update() {
        const draft = this.editor();
        if (!draft?.fields().valid()) return;
        draft.session.update();
        this.editor.set(null);
    }

    apply() {
        const links = this.batch()
            .items()
            .flatMap((item) => {
                const value = this.batch().includes(item.id)
                    ? item.kind === 'remove'
                        ? null
                        : item.proposed
                    : item.kind === 'add'
                      ? null
                      : item.original;
                const route = features.find((feature) => feature.name === item.id)?.route;
                return value && route ? [{ ...value, route }] : [];
            });
        this.applied.set(links.sort((left, right) => Number(right.pinned) - Number(left.pinned)));
    }

    reset() {
        this.batch.set(new PuiDraftBatch(proposals));
        this.applied.set(null);
    }
}
