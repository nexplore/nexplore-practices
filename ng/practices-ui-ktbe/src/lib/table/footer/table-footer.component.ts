import { ChangeDetectionStrategy, Component, ContentChildren, HostBinding, QueryList } from '@angular/core';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
import { PuibeTableRowComponent } from '../row/table-row.component';

@Component({
    standalone: true,
    selector: 'puibe-table-footer',
    templateUrl: './table-footer.component.html',
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `table-footer-group`).
    styles: '@layer components { :host { display: table-footer-group; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuibeTableFooterComponent {
    @HostBinding('attr.role')
    public role = 'rowgroup';

    @ContentChildren(PuibeTableRowComponent)
    public rows: QueryList<PuibeTableRowComponent>;
}
