import {
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    inject,
    Injectable,
    input,
    signal,
} from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiActionOrigin } from './action';

export interface PuiActivityEntry {
    readonly key: number;
    readonly id: string;
    readonly title: string;
    readonly origin: PuiActionOrigin;
    readonly status: 'running' | 'review' | 'applied' | 'failed' | 'cancelled';
}

@Injectable({ providedIn: 'root' })
export class PuiAgentActivity {
    private counter = 0;
    private readonly history = signal<readonly PuiActivityEntry[]>([]);
    readonly entries = this.history.asReadonly();

    /** Log identifiers and status only. Inputs, results and error details can contain private data. */
    start(action: { id: string; title: string }, origin: PuiActionOrigin) {
        const key = ++this.counter;
        const entry: PuiActivityEntry = { key, id: action.id, title: action.title, origin, status: 'running' };
        this.history.update((entries) => [entry, ...entries].slice(0, 100));
        return (status: PuiActivityEntry['status']) =>
            this.history.update((entries) => entries.map((item) => (item.key === key ? { ...item, status } : item)));
    }
    lastOrigin(id: string) {
        return this.entries().find((entry) => entry.id === id && entry.status === 'applied')?.origin;
    }
}

@Directive({
    selector: '[puiAgentOrigin]',
    host: { class: 'pui-agent-origin', '[attr.data-origin]': 'origin()', '[attr.data-agent-label]': 'badge()' },
})
export class PuiAgentOriginDirective {
    readonly origin = input.required<PuiActionOrigin | undefined>({ alias: 'puiAgentOrigin' });
    private readonly label = injectLabel();
    protected readonly badge = computed(() =>
        this.origin()?.startsWith('agent-') ? this.label('Practices.Agent_agent') : null
    );
}

@Component({
    selector: 'pui-agent-activity',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiAgentOriginDirective, PuiIconComponent],
    host: { class: 'pui-agent-activity' },
    template: `
        <ol role="log" [attr.aria-label]="label('Practices.Agent_activity')">
            @for (entry of activity.entries(); track entry.key) {
                <li [attr.data-status]="entry.status">
                    <pui-icon [name]="icons[entry.status]" size="xs" />
                    <div>
                        <strong>{{ label(entry.title) }}</strong>
                        <span [puiAgentOrigin]="entry.origin">{{ label('Practices.Agent_' + entry.origin) }}</span>
                    </div>
                    <span>{{ label('Practices.Agent_' + entry.status) }}</span>
                </li>
            } @empty {
                <li><pui-icon name="info" size="xs" />{{ label('Practices.Agent_empty') }}</li>
            }
        </ol>
    `,
})
export class PuiAgentActivityComponent {
    protected readonly icons = {
        review: 'info',
        running: 'spinner',
        applied: 'check',
        failed: 'error',
        cancelled: 'minus',
    } as const;
    protected readonly activity = inject(PuiAgentActivity);
    protected readonly label = injectLabel();
}
