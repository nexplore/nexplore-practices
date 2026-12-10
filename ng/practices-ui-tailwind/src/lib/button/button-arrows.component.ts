import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input } from '@angular/core';
import { PuiIconGoBackComponent } from '../icons/icon-go-back.component';
import { PuiIconGoNextComponent } from '../icons/icon-go-next.component';
import { setHostClassNames } from '../util/utils';
import { Variant as ButtonVariant, PuiButtonDirective } from './button.directive';

type Variant = 'left-arrow' | 'right-arrow';

const leftArrowClassNames = '-mr-11 -ml-2';
const rightArrowClassNames = '-ml-10 -mr-3';

@Component({
    selector: 'pui-button-arrows',
    templateUrl: './button-arrows.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconGoBackComponent, PuiIconGoNextComponent],
})
export class PuiButtonArrowsComponent {
    private _parentButtonDirective = inject(PuiButtonDirective);
    private _elementRef = inject(ElementRef);

    readonly variant = input<Variant>('right-arrow');

    readonly fillClassName = computed(() => this._fillClassName(this._parentButtonDirective.variant()));

    constructor() {
        effect(() => {
            const variant = this.variant();
            setHostClassNames(
                {
                    [leftArrowClassNames]: variant === 'left-arrow',
                    [rightArrowClassNames]: variant === 'right-arrow',
                },
                this._elementRef,
            );
        });
    }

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
