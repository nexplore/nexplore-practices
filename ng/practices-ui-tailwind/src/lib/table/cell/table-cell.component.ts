import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiAddTitleIfEllipsisDirective } from '../../util/add-title-if-ellipsis.directive';
import { PuiTableCellDirective } from './table-cell.directive';

@Component({
    selector: 'pui-table-cell',
    templateUrl: './table-cell.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiAddTitleIfEllipsisDirective, { directive: PuiTableCellDirective, inputs: ['noPadding'] }],
    host: {
        role: 'cell',
        '[class.text-left]': "align() === 'left'",
        '[class.text-center]': "align() === 'center'",
        '[class.text-right]': "align() === 'right'",
    },
})
export class PuiTableCellComponent {
    readonly align = input<'center' | 'right' | 'left'>('left');
}
