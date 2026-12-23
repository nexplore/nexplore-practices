import { ChangeDetectionStrategy, Component, HostBinding, Input } from '@angular/core';
import { PuibeAddTitleIfEllipsisDirective } from '../../util/add-title-if-ellipsis.directive';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
import { PuibeTableCellDirective } from './table-cell.directive';

@Component({
    standalone: true,
    selector: 'puibe-table-cell',
    templateUrl: './table-cell.component.html',
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `table-cell`).
    styles: '@layer components { :host { display: table-cell; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuibeAddTitleIfEllipsisDirective, { directive: PuibeTableCellDirective, inputs: ['noPadding'] }],
})
export class PuibeTableCellComponent {
    @HostBinding('attr.role')
    public role = 'cell';

    @Input() public align: 'center' | 'right' | 'left' = 'left';

    @HostBinding('class')
    public get className() {
        return `text-${this.align}`;
    }
}
