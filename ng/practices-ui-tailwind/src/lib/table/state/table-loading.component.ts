import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';

/**
 * Composable loading-state indicator for a table cell (`<tr puiTableRow><td puiTableCell colspan="100"><pui-table-loading /></td></tr>`).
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
