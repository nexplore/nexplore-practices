import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PuiIconGoBackComponent } from '../icons/icon-go-back.component';
import { PuiIconGoNextComponent } from '../icons/icon-go-next.component';
import { Variant as ButtonVariant, PuiButtonDirective } from './button.directive';

type Variant = 'left-arrow' | 'right-arrow';

@Component({
    selector: 'pui-button-arrows',
    templateUrl: './button-arrows.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconGoBackComponent, PuiIconGoNextComponent],
    host: {
        class: 'pui-button-arrows',
        '[attr.data-variant]': 'variant()',
    },
})
export class PuiButtonArrowsComponent {
    private _parentButtonDirective = inject(PuiButtonDirective);

    readonly variant = input<Variant>('right-arrow');

    readonly fillClassName = computed(() => this._fillClassName(this._parentButtonDirective.variant()));

    private _fillClassName(variant: ButtonVariant) {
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
