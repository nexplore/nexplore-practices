import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ConnectedPosition } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import {
    AfterContentChecked,
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    TemplateRef,
    inject,
    input,
    output,
    signal,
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
    standalone: true,
    selector: 'pui-dropdown-button',
    templateUrl: './dropdown-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        PuiButtonDirective,
        PuiIconArrowComponent,
        CdkMenu,
        CdkMenuItem,
        CdkMenuTrigger,
        TranslateModule,
    ],
})
export class PuiDropdownButtonComponent implements AfterViewInit, AfterContentChecked {
    private _router = inject(Router);

    private readonly _menuMinWidth = signal('');
    private readonly _buttonPaddingLeftPx = signal(0);
    private readonly _buttonPaddingRightPx = signal(0);

    readonly uniqueId = nextUniqueId++;
    readonly uniqueIdTrigger = `dropdown-trigger-${this.uniqueId}`;
    readonly menuMinWidth = this._menuMinWidth.asReadonly();
    readonly buttonPaddingLeftPx = this._buttonPaddingLeftPx.asReadonly();
    readonly buttonPaddingRightPx = this._buttonPaddingRightPx.asReadonly();

    readonly triggerButton = viewChild<ElementRef<HTMLButtonElement>>('triggerButton');

    readonly options = input<DropdownMenuOption[]>([]);

    readonly hideArrows = input(false);

    readonly size = input<Size>('large');

    readonly menuPositions = input<ConnectedPosition[] | undefined>(undefined);

    readonly menuAlignment = input<'left' | 'right'>('left');

    readonly menuOpen = output<void>();

    readonly menuClose = output<void>();

    // CdkMenu menu should handle this aria state, but it doesn't set to false when closing via click outside of menu, so we do it manually
    isExpanded = false;

    ngAfterViewInit(): void {
        this.computeMenuStyles();
    }

    ngAfterContentChecked(): void {
        this.computeMenuStyles();
    }

    handleOpen(): void {
        this.menuOpen.emit();
        this.isExpanded = true;
    }

    handleClose(): void {
        this.menuClose.emit();
        this.isExpanded = false;
    }

    handleMenuItemTriggered(option: DropdownMenuOption): void {
        if (option.onClickHandler) {
            option.onClickHandler(option);
        }

        // setting on button directly is not compatible with cdkMenuItem
        if (option.routerLink) {
            this._router.navigate([option.routerLink], { queryParams: option.queryParams });
        }
    }

    getMenuPositions(): ConnectedPosition[] {
        const menuPositions = this.menuPositions();
        if (menuPositions) {
            return menuPositions;
        }

        switch (this.menuAlignment()) {
            case 'left':
                return [LEFT_ALIGNED_MENU_POSITION];
            case 'right':
                return [RIGHT_ALIGNED_MENU_POSITION];
            default:
                return [LEFT_ALIGNED_MENU_POSITION];
        }
    }

    // match the menu's width and padding with the button triggering it
    private computeMenuStyles(): void {
        const triggerButton = this.triggerButton()?.nativeElement;
        if (triggerButton == null) {
            return;
        }

        this._menuMinWidth.set(`${triggerButton.clientWidth}px`);

        const computedStyles = window.getComputedStyle(triggerButton);
        this._buttonPaddingLeftPx.set(parseInt(computedStyles.paddingLeft));
        this._buttonPaddingRightPx.set(parseInt(computedStyles.paddingRight));
    }
}
