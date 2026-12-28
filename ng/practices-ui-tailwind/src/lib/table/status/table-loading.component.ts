import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiIconComponent } from '../../icons/icon.component';

/**
 * Loading state of a table, shown by the layouts while loading. Project it to replace the default.
 */
@Component({
    selector: 'pui-table-loading',
    template: `<pui-icon name="spinner" class="absolute inset-0 m-auto size-5" />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: {
        class: 'pui-table-loading',
    },
})
export class PuiTableLoadingComponent {}
