import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiNotification, PuiToastService } from '../toaster/toaster';
import { injectLabel } from '../labels/labels';
@Component({
    selector: 'pui-notification-center',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent],
    host: { class: 'pui-notification-center' },
    template: ` <button
            type="button"
            class="pui-notification-trigger"
            aria-haspopup="dialog"
            (click)="open.set(true)"
            [attr.aria-expanded]="open()"
        >
            <ng-content>{{ label('Practices.Blocks_notifications') }}</ng-content>
            @if (unread()) {
                <span class="pui-unread-count">{{ unread() }}</span>
            }
        </button>
        <pui-sheet [(open)]="open" side="auto" titleKey="Practices.Blocks_notifications"
            ><h2 slot="title" class="m-0">{{ label('Practices.Blocks_notifications') }}</h2>
            @if (groups().length) {
                <button slot="actions" type="button" (click)="clear()">{{ label('Practices.Blocks_clear') }}</button>
            }
            @for (group of groups(); track group[0]) {
                <h3>{{ label(group[0]) }}</h3>
                @for (item of group[1]; track item.id) {
                    <article [attr.data-read]="item.read">
                        {{ label(item.message) }}
                        @if (!item.read) {
                            <button type="button" (click)="mark(item.id)">{{ label('Practices.Blocks_read') }}</button>
                        }
                        @if (item.action; as action) {
                            <button type="button" (click)="service.act(item)">{{ label(action.label) }}</button>
                        }
                    </article>
                }
            } @empty {
                <p>{{ label('Practices.Blocks_empty') }}</p>
            }
        </pui-sheet>`,
})
export class PuiNotificationCenterComponent {
    readonly service = inject(PuiToastService);
    readonly label = injectLabel();
    readonly open = model(false);
    readonly unread = computed(() => this.service.inbox().filter((item) => !item.read).length);
    readonly groups = computed(() => {
        const groups = new Map<string, PuiNotification[]>();
        for (const item of this.service.inbox()) {
            const key = item.group ?? 'Practices.Blocks_notifications';
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)?.push(item);
        }
        return Array.from(groups.entries());
    });
    mark(id: number) {
        this.service.inbox.update((items) => items.map((item) => (item.id === id ? { ...item, read: true } : item)));
    }
    clear() {
        this.service.stack().forEach((item) => this.service.dismiss(item.id));
        this.service.inbox.set([]);
    }
}
