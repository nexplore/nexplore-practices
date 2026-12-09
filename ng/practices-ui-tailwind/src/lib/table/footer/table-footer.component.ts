import { ChangeDetectionStrategy, Component, contentChildren } from '@angular/core';
import { PuiTableRowComponent } from '../row/table-row.component';

@Component({
    selector: 'pui-table-footer',
    templateUrl: './table-footer.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'table-footer-group',
        role: 'rowgroup',
    },
})
export class PuiTableFooterComponent {
    readonly rows = contentChildren(PuiTableRowComponent);
}
