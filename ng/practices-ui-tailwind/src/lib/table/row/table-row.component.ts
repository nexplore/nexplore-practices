import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, forwardRef, inject, input } from '@angular/core';
import { PuiTableCellComponent } from '../cell/table-cell.component';
import { PuiTableComponent } from '../table.component';

@Component({
    selector: 'pui-table-row',
    templateUrl: './table-row.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, NgComponentOutlet, forwardRef(() => PuiTableCellComponent)],
    host: {
        class: 'group table-row font-light',
        role: 'row',
    },
})
export class PuiTableRowComponent {
    private readonly _table = inject(PuiTableComponent);

    readonly borderBottom = input(true, { transform: booleanAttribute });

    readonly borderTop = input(false, { transform: booleanAttribute });

    readonly beforeColumnTemplate = this._table.currentBeforeColumnTemplate.asReadonly();
}
