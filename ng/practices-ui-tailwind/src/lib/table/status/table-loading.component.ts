import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';

/**
 * Loading state of a table, shown by the layouts while loading. Project it to replace the default.
 */
@Component({
    selector: 'pui-table-loading',
    template: `<pui-icon-spinner class="m-auto my-6 flex w-6 justify-stretch" />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconSpinnerComponent],
    host: {
        class: 'pui-table-loading',
    },
})
export class PuiTableLoadingComponent {}
