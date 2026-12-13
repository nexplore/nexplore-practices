import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Bar above a table for its search, filters, column menu and actions. Project it into `pui-table` /
 * `pui-grid-table`; its content reaches the table (e.g. `input[puiTableFilter]`, `pui-column-visibility-menu`).
 */
@Component({
    selector: 'pui-table-toolbar',
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-table-toolbar' },
})
export class PuiTableToolbarComponent {}
