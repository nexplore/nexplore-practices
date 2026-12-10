import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiButtonDirective, Variant } from './button.directive';

@Component({
    selector: 'pui-button-spinner',
    templateUrl: './button-spinner.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconSpinnerComponent],
    host: { class: 'pui-button-spinner' },
})
export class PuiButtonSpinnerComponent {
    private _parentButtonDirective = inject(PuiButtonDirective);

    readonly busy = this._parentButtonDirective.isBusy;
    readonly buttonSize = this._parentButtonDirective.size;
    readonly fillClassName = computed(() => this._fillClassName(this._parentButtonDirective.variant()));

    private _fillClassName(variant: Variant) {
        switch (variant) {
            case 'primary':
                return 'fill-button-primary-foreground';
            case 'danger-primary':
                return 'fill-destructive-foreground';
            case 'accept-primary':
                return 'fill-success-foreground';
            case 'secondary':
                return 'fill-button-default-foreground';
            case 'danger':
                return 'fill-destructive';
            case 'accept':
                return 'fill-success';
            default:
                return 'fill-foreground';
        }
    }
}
