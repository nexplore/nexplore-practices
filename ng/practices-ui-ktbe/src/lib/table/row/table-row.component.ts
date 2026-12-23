import { AsyncPipe, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, Input, forwardRef } from '@angular/core';
import { PuibeTableComponent } from '../table.component';
import { ClassNames } from '../constants';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
import { PuibeTableCellComponent } from '../cell/table-cell.component';

@Component({
    standalone: true,
    selector: 'puibe-table-row',
    templateUrl: './table-row.component.html',
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `table-row`).
    styles: '@layer components { :host { display: table-row; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AsyncPipe, NgTemplateOutlet, NgComponentOutlet, forwardRef(() => PuibeTableCellComponent)],
})
export class PuibeTableRowComponent {
    @HostBinding('class')
    public className = ClassNames.TABLE_ROW;

    @HostBinding('attr.role')
    public role = 'row';

    @Input()
    public borderBottom = true;

    @Input()
    public borderTop = false;

    public readonly beforeColumnTemplate$ = this._table.beforeColumnTemplate$;

    constructor(private _table: PuibeTableComponent) {}
}
