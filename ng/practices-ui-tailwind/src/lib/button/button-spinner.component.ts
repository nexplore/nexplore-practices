import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiButtonDirective, Variant } from './button.directive';

@Component({
    standalone: true,
    selector: 'pui-button-spinner',
    templateUrl: './button-spinner.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconSpinnerComponent, NgClass],
})
export class PuiButtonSpinnerComponent {
    private _parentButtonDirective = inject(PuiButtonDirective);

    readonly busy = this._parentButtonDirective.isBusy;
    readonly buttonSize = this._parentButtonDirective.size;
    readonly fillClassName = computed(() => this._fillClassName(this._parentButtonDirective.variant()));

    private _fillClassName(variant: Variant) {
        switch (variant) {
            case 'primary':
            case 'danger-primary':
            case 'accept-primary':
                return 'fill-white';
            case 'secondary':
                return 'fill-black';
            case 'danger':
                return 'fill-brand';
            case 'accept':
                return 'fill-green';
            default:
                return 'fill-black';
        }
    }
}
