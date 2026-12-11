import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiIconComponent } from '../../icons/icon.component';

/**
 * Loading state of a table, shown by the layouts while loading. Project it to replace the default.
 */
@Component({
    selector: 'pui-table-loading',
    template: `<pui-icon name="spinner" class="m-auto my-6 flex h-6 w-6 justify-stretch" />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: {
        class: 'pui-table-loading',
    },
})
export class PuiTableLoadingComponent {}
