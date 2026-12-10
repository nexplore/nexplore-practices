import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PuiTableHost } from '../table-host';

/**
 * Visually hidden `aria-live="polite"` announcer of the table state: the number of rows once loaded, or that there
 * are no entries. The layouts render it; place it yourself only in custom layouts.
 */
@Component({
    selector: 'pui-table-status',
    template: `
        @if (!busy()) {
            @if (count()) {
                {{ 'Practices.Labels_Table_NumberOfEntries' | translate: { count: count() } }}
            } @else {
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
    private readonly _host = inject(PuiTableHost);

    readonly noItemsMessage = input<string | undefined>(undefined);

    readonly busy = computed(() => this._host.core.busy());
    readonly count = computed(() => this._host.core.rows().length);
}
