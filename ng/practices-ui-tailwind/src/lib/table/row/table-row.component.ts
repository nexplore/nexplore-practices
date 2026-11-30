import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    HostBinding,
    forwardRef,
    inject,
    input,
} from '@angular/core';
import { PuiTableCellComponent } from '../cell/table-cell.component';
import { ClassNames } from '../constants';
import { PuiTableComponent } from '../table.component';

@Component({
    standalone: true,
    selector: 'pui-table-row',
    templateUrl: './table-row.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, NgComponentOutlet, forwardRef(() => PuiTableCellComponent)],
})
export class PuiTableRowComponent {
    private _table = inject(PuiTableComponent);

    @HostBinding('class')
    className = ClassNames.TABLE_ROW;

    @HostBinding('attr.role')
    role = 'row';

    readonly borderBottom = input(true, { transform: booleanAttribute });

    readonly borderTop = input(false, { transform: booleanAttribute });

    readonly beforeColumnTemplate = this._table.currentBeforeColumnTemplate.asReadonly();
}
