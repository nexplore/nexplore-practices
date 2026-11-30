import { ChangeDetectionStrategy, Component, contentChildren, HostBinding } from '@angular/core';
import { PuiTableRowComponent } from '../row/table-row.component';

@Component({
    standalone: true,
    selector: 'pui-table-footer',
    templateUrl: './table-footer.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [],
})
export class PuiTableFooterComponent {
    @HostBinding('class')
    className = 'table-footer-group';

    @HostBinding('attr.role')
    role = 'rowgroup';

    readonly rows = contentChildren(PuiTableRowComponent);
}
