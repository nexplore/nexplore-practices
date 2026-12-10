import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';

/**
 * Visually hidden `aria-live="polite"` status announcer for table interactions
 * (sorting, paging, page size, filtering, entry count, empty state).
 *
 * Place inside a `[puiTableViewSource]` host (or pass `[viewSource]` explicitly).
 */
@Component({
    selector: 'pui-table-status',
    template: `
        @if (busy()) {
            @if (interactionNotification(); as notification) {
                {{ notification.key | translate: notification }}
            }
        } @else if (busy() === false) {
            @if (itemsCount(); as count) {
                {{ 'Practices.Labels_Table_NumberOfEntries' | translate: { count } }}
            }
            @if (noItems() === true) {
                {{ noItemsMessage() ?? ('Practices.Labels_Table_NoEntries' | translate) }}
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe],
    host: {
        class: 'pui-table-status',
        'aria-live': 'polite',
    },
})
export class PuiTableStatusComponent {
    private readonly _injectedViewSource = inject(PuiTableViewSourceDirective, { optional: true });

    /** Optional explicit view source directive reference when placed outside its subtree. */
    readonly viewSource = input<PuiTableViewSourceDirective<any> | undefined>(undefined);

    readonly noItemsMessage = input<string | undefined>(undefined);

    private readonly _source = computed(() => this.viewSource() ?? this._injectedViewSource);

    readonly busy = computed(() => this._source()?.busy());

    readonly itemsCount = computed(() => this._source()?.itemsCount());

    readonly noItems = computed(() => this._source()?.noItems());

    readonly interactionNotification = computed(() => this._source()?.interactionNotification() ?? null);
}
