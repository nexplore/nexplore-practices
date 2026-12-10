import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    output,
    signal,
    TemplateRef,
    viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

import { PuiButtonDirective, Size } from '../button/button.directive';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

export interface DropdownMenuOption {
    routerLink?: string;
    queryParams?: object;
    onClickHandler?: (option: DropdownMenuOption) => void;
    labelTranslationKey?: string;
    labelContent?: any;
    iconTemplate?: TemplateRef<any>;
}

const LEFT_ALIGNED_MENU_POSITION: ConnectedPosition = {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top',
};

const RIGHT_ALIGNED_MENU_POSITION: ConnectedPosition = {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'end',
    overlayY: 'top',
};

let nextUniqueId = 0;

@Component({
    selector: 'pui-dropdown-button',
    templateUrl: './dropdown-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        NgTemplateOutlet,
        PuiButtonDirective,
        PuiIconArrowComponent,
        CdkMenu,
        CdkMenuItem,
        CdkMenuTrigger,
        TranslateModule,
    ],
    host: { class: 'pui-dropdown-button' },
})
export class PuiDropdownButtonComponent {
    private readonly _router = inject(Router);

    readonly uniqueIdTrigger = `dropdown-trigger-${nextUniqueId++}`;

    /** The min-width and horizontal padding of the menu, matching the trigger button (measured when the menu opens). */
    protected readonly menuStyles = signal({ minWidth: '', paddingLeftPx: 0, paddingRightPx: 0 });

    private readonly _triggerButton = viewChild.required<ElementRef<HTMLButtonElement>>('triggerButton');

    readonly options = input<DropdownMenuOption[]>([]);

    readonly hideArrows = input(false);

    readonly size = input<Size>('large');

    readonly menuPositions = input<ConnectedPosition[] | undefined>(undefined);

    readonly menuAlignment = input<'left' | 'right'>('left');

    readonly menuOpen = output<void>();

    readonly menuClose = output<void>();

    // CdkMenu menu should handle this aria state, but it doesn't set to false when closing via click outside of menu, so we do it manually
    protected readonly isExpanded = signal(false);

    protected readonly effectiveMenuPositions = computed<ConnectedPosition[]>(
        () =>
            this.menuPositions() ?? [
                this.menuAlignment() === 'right' ? RIGHT_ALIGNED_MENU_POSITION : LEFT_ALIGNED_MENU_POSITION,
            ],
    );

    protected handleOpen(): void {
        this._measureMenuStyles();
        this.isExpanded.set(true);
        this.menuOpen.emit();
    }

    protected handleClose(): void {
        this.isExpanded.set(false);
        this.menuClose.emit();
    }

    protected handleMenuItemTriggered(option: DropdownMenuOption): void {
        option.onClickHandler?.(option);

        // setting on button directly is not compatible with cdkMenuItem
        if (option.routerLink) {
            this._router.navigate([option.routerLink], { queryParams: option.queryParams });
        }
    }

    // match the menu's width and padding with the button triggering it
    private _measureMenuStyles(): void {
        const triggerButton = this._triggerButton().nativeElement;
        const computedStyles = getComputedStyle(triggerButton);
        this.menuStyles.set({
            minWidth: `${triggerButton.clientWidth}px`,
            paddingLeftPx: parseInt(computedStyles.paddingLeft),
            paddingRightPx: parseInt(computedStyles.paddingRight),
        });
    }
}
