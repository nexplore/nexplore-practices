import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input } from '@angular/core';
import { PuiIconGoBackComponent } from '../icons/icon-go-back.component';
import { PuiIconGoNextComponent } from '../icons/icon-go-next.component';
import { setHostClassNames } from '../util/utils';
import { Variant as ButtonVariant, PuiButtonDirective } from './button.directive';

type Variant = 'left-arrow' | 'right-arrow';

const leftArrowClassNames = '-mr-11 -ml-2';
const rightArrowClassNames = '-ml-10 -mr-3';

@Component({
    standalone: true,
    selector: 'pui-button-arrows',
    templateUrl: './button-arrows.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconGoBackComponent, PuiIconGoNextComponent, NgClass],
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
