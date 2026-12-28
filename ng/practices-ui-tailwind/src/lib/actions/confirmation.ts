import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiBatchReview, PuiBatchReviewComponent } from '../change-review/batch-review';
import { injectLabel } from '../labels/labels';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiActionRequest } from './action';
import { PuiAgentOriginDirective } from './activity';

export interface PuiPendingAction extends PuiActionRequest {
    readonly batch?: PuiBatchReview;
    decide(approved: boolean): void;
}

export type PuiActionPresenter = (item: PuiPendingAction) => void;

/** A presenter decides where to show a request. Only an applied, idle batch can finish as approved. */
export function presentAction(
    present: PuiActionPresenter,
    request: PuiActionRequest,
    abort?: AbortSignal,
    batch?: PuiBatchReview
): Promise<boolean> {
    if (abort?.aborted) return Promise.resolve(false);
    return new Promise((resolve, reject) => {
        let settled = false;
        const cancel = () => item.decide(false);
        const item: PuiPendingAction = {
            ...request,
            batch,
            decide: (approved) => {
                if (settled || (approved && batch && (!batch.approved() || batch.busy() || batch.aborted()))) return;
                settled = true;
                abort?.removeEventListener('abort', cancel);
                if (!approved) batch?.abort();
                resolve(approved);
            },
        };
        abort?.addEventListener('abort', cancel, { once: true });
        try {
            present(item);
        } catch (error) {
            abort?.removeEventListener('abort', cancel);
            batch?.abort();
            reject(error);
        }
    });
}

@Injectable({ providedIn: 'root' })
export class PuiActionConfirm {
    private readonly queue = signal<readonly PuiPendingAction[]>([]);
    readonly pending = computed(() => this.queue()[0] as PuiPendingAction | undefined);

    constructor() {
        inject(DestroyRef).onDestroy(() => this.queue().forEach((item) => item.decide(false)));
    }

    request(request: PuiActionRequest, abort?: AbortSignal, batch?: PuiBatchReview): Promise<boolean> {
        let current: PuiPendingAction;
        return presentAction(
            (item) => {
                current = {
                    ...item,
                    decide: (approved) => {
                        if (!approved || this.pending() === current) item.decide(approved);
                    },
                };
                this.queue.update((items) => [...items, current]);
            },
            request,
            abort,
            batch
        ).finally(() => {
            this.queue.update((items) => items.filter((candidate) => candidate !== current));
        });
    }
}

@Component({
    selector: 'pui-action-confirm',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent, PuiBatchReviewComponent, PuiButtonDirective, PuiAgentOriginDirective],
    host: { class: 'pui-action-confirm' },
    template: `
        @for (request of active(); track request) {
            <pui-sheet side="auto" [open]="true" (openChange)="!$event && dismiss(request)" [titleKey]="request.title">
                <div class="pui-action-review">
                    <header>
                        <span [puiAgentOrigin]="request.origin">{{ label('Practices.Agent_' + request.origin) }}</span>
                        @if (request.description) {
                            <p>{{ label(request.description) }}</p>
                        }
                    </header>
                    @if (request.batch; as batch) {
                        <pui-batch-review
                            [review]="batch"
                            (done)="request.decide(true)"
                            (cancelled)="request.decide(false)"
                        />
                    } @else if (request.input !== undefined) {
                        <pre>{{ details() }}</pre>
                    }
                </div>
                <ng-container slot="actions">
                    @if (!request.batch) {
                        <button puiButton (click)="request.decide(false)">{{ label('Practices.Agent_cancel') }}</button>
                        <button puiButton variant="primary" (click)="request.decide(true)">
                            {{ label('Practices.Agent_approve') }}
                        </button>
                    }
                </ng-container>
            </pui-sheet>
        }
    `,
})
export class PuiActionConfirmComponent {
    protected readonly confirm = inject(PuiActionConfirm);
    protected readonly label = injectLabel();
    protected readonly active = computed(() => {
        const first = this.confirm.pending();
        return first ? [first] : [];
    });
    protected dismiss(request: PuiPendingAction) {
        request.decide(!!request.batch?.approved() && !request.batch.busy());
    }
    protected readonly details = computed(() => JSON.stringify(this.confirm.pending()?.input, null, 2));
}
