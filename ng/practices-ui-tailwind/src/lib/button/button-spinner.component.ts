import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiButtonDirective } from './button.directive';

@Component({
    selector: 'pui-button-spinner',
    templateUrl: './button-spinner.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-button-spinner' },
})
export class PuiButtonSpinnerComponent {
    private _parentButtonDirective = inject(PuiButtonDirective);

    readonly busy = this._parentButtonDirective.isBusy;
    readonly buttonSize = this._parentButtonDirective.size;
}
