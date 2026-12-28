import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiChangeItemComponent, PuiChangeSetComponent } from './change-review';
import { isPuiChangeSet, PuiChangeResult, PuiChangeRow, PuiChangeSetDto } from './change-set-dto';
import { PuiDraft, PuiDraftBatch } from './drafts';

/** A declined request never reached the server. Its selection remains available for review. */
export type PuiApplyChanges = (
    ids: readonly string[],
    signal: AbortSignal
) => Promise<readonly PuiChangeResult[] | 'declined'>;

function draft(row: PuiChangeRow): PuiDraft<PuiChangeRow> {
    const { kind, id } = row;
    if (kind === 'remove') return { kind, id, original: row };
    if (kind === 'add') return { kind, id, proposed: row };
    return { kind, id, original: row, proposed: row };
}

/** Keeps selection separate from the server's per-row acknowledgements. A retry never replays a success. */
export class PuiBatchReview {
    readonly batch: PuiDraftBatch<PuiChangeRow>;
    private readonly progress = signal<ReadonlyMap<string, PuiChangeResult>>(new Map());
    private readonly running = signal<readonly string[]>([]);
    private readonly stopped = signal(false);
    private readonly aborter = new AbortController();
    readonly results = computed(() => [...this.progress().values()]);
    readonly busy = computed(() => this.running().length > 0);
    readonly aborted = this.stopped.asReadonly();
    readonly approved = computed(() => this.results().length > 0);
    readonly failed = computed(() => this.results().filter((row) => row.status === 'failed').length);
    readonly selected = computed(() => this.batch.selected().map((row) => row.id));

    constructor(
        readonly proposal: PuiChangeSetDto,
        private readonly apply: PuiApplyChanges
    ) {
        if (!isPuiChangeSet(proposal)) throw new Error('Invalid change set');
        this.batch = new PuiDraftBatch(proposal.rows.map(draft));
    }

    status(id: string) {
        if (this.running().includes(id)) return 'applying';
        return this.progress().get(id)?.status ?? (this.approved() ? 'skipped' : undefined);
    }
    error(id: string) {
        return this.progress().get(id)?.error;
    }
    approve(all = false) {
        if (this.approved()) return;
        return this.submit(all ? this.proposal.rows.map((row) => row.id) : this.selected());
    }
    retry(id: string) {
        if (this.status(id) === 'failed') return this.submit([id]);
        return;
    }
    abort() {
        this.stopped.set(true);
        this.aborter.abort();
        this.running.set([]);
    }
    private async submit(ids: readonly string[]) {
        if (!ids.length || this.busy() || this.aborted()) return;
        this.running.set(ids);
        let results: readonly PuiChangeResult[] | 'declined';
        try {
            results = await this.apply(ids, this.aborter.signal);
        } catch {
            // A transport error has no per-row acknowledgements.
            results = [];
        }
        this.running.set([]);
        if (this.aborted() || results === 'declined') return;
        const next = new Map(this.progress());
        for (const id of ids) {
            const rows = Array.isArray(results) ? results.filter((result) => result?.id === id) : [];
            const success = rows.length === 1 && rows[0].status === 'applied';
            const error = rows.length === 1 && typeof rows[0].error === 'string' ? rows[0].error : undefined;
            next.set(id, success ? { id, status: 'applied' } : { id, status: 'failed', error });
        }
        this.progress.set(next);
    }
}

@Component({
    selector: 'pui-batch-review',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-batch-review' },
    imports: [PuiChangeSetComponent, PuiChangeItemComponent, PuiButtonDirective, PuiIconComponent],
    template: `
        @let state = review();
        <pui-change-set [heading]="state.proposal.summary">
            <ng-container slot="context"><ng-content select="[slot=context]" /></ng-container>
            <div slot="summary">
                <span role="status" aria-atomic="true">
                    @if (state.aborted()) {
                        {{ label('Practices.Agent_cancelled') }}
                    } @else if (state.approved()) {
                        {{
                            label('Practices.Agent_result', {
                                count: state.results().length - state.failed(),
                                failed: state.failed(),
                            })
                        }}
                    } @else {
                        {{
                            label('Practices.Agent_selected', {
                                count: state.selected().length,
                                total: state.proposal.rows.length,
                            })
                        }}
                    }
                </span>
                @if (!state.approved() && !state.aborted() && state.proposal.rows.length > 1) {
                    <button type="button" [disabled]="state.busy()" (click)="state.batch.includeAll(!allSelected())">
                        {{ label(allSelected() ? 'Practices.Agent_clearAll' : 'Practices.Agent_selectAll') }}
                    </button>
                }
            </div>
            <div class="pui-batch-rows" #list>
                @for (row of rows(); track row.id) {
                    <pui-change-item
                        [name]="row.name"
                        [kind]="row.kind"
                        [changes]="row.changes"
                        [included]="state.approved() || state.aborted() ? undefined : state.batch.includes(row.id)"
                        [selectionDisabled]="state.busy()"
                        [expanded]="state.status(row.id) === 'failed'"
                        (includedChange)="state.batch.include(row.id, !!$event)"
                    >
                        @if (state.error(row.id); as reason) {
                            <p role="alert">{{ reason }}</p>
                        }
                        <span slot="action" [attr.data-status]="state.status(row.id)">
                            @if (state.status(row.id); as status) {
                                <span>
                                    @if (status === 'applied') {
                                        <pui-icon name="check" size="xs" />
                                    } @else if (status === 'failed') {
                                        <pui-icon name="error" size="xs" />
                                    }
                                    {{ label('Practices.Agent_' + status) }}
                                </span>
                                @if (status === 'failed' && !state.aborted()) {
                                    <button
                                        puiButton
                                        type="button"
                                        size="small"
                                        [disabled]="state.busy()"
                                        [attr.aria-label]="label('Practices.Agent_retryRow', { name: row.name })"
                                        (click)="state.retry(row.id)"
                                    >
                                        {{ label('Practices.Agent_retry') }}
                                    </button>
                                }
                            }
                        </span>
                    </pui-change-item>
                }
            </div>
            <ng-container slot="actions">
                @if (!state.aborted()) {
                    @if (state.approved() && !state.busy()) {
                        <button puiButton variant="primary" type="button" (click)="done.emit(state.results())">
                            {{ label('Practices.Agent_done') }}
                        </button>
                    } @else {
                        <button puiButton type="button" (click)="state.abort(); cancelled.emit()">
                            {{ label('Practices.Agent_cancel') }}
                        </button>
                        <button
                            puiButton
                            type="button"
                            variant="primary"
                            [disabled]="state.busy() || !state.selected().length"
                            (click)="state.approve()"
                        >
                            @if (state.busy()) {
                                {{ label('Practices.Agent_applying') }}
                            } @else {
                                {{
                                    label(
                                        allSelected() ? 'Practices.Agent_approveAll' : 'Practices.Agent_approveSelected'
                                    )
                                }}
                            }
                        </button>
                    }
                }
            </ng-container>
        </pui-change-set>
    `,
})
export class PuiBatchReviewComponent {
    readonly review = input.required<PuiBatchReview>();
    readonly done = output<readonly PuiChangeResult[]>();
    readonly cancelled = output<void>();
    protected readonly label = injectLabel();
    protected readonly allSelected = computed(
        () => this.review().selected().length === this.review().proposal.rows.length
    );
    protected readonly rows = computed(() => {
        const state = this.review();
        const failed = new Set(
            state
                .results()
                .filter((result) => result.status === 'failed')
                .map((result) => result.id)
        );
        const rows = state.proposal.rows;
        if (!failed.size) return rows;
        return [...rows.filter((row) => failed.has(row.id)), ...rows.filter((row) => !failed.has(row.id))];
    });
    private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

    constructor() {
        afterRenderEffect(() => {
            // A decision may have been made at the end of a long list. Show the failed rows first.
            if (this.review().approved()) this.list().nativeElement.scrollTop = 0;
        });
    }
}
