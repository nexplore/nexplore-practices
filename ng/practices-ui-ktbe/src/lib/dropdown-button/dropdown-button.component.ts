import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ConnectedPosition } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import {
    AfterContentChecked,
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnDestroy,
    Output,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';

import { PuibeButtonDirective, Size } from '../button/button.directive';
import { PuibeIconArrowComponent } from '../icons/icon-arrow.component';

export interface DropdownMenuOption {
    routerLink?: string;
    queryParams?: object;
    onClickHandler?: (option: DropdownMenuOption) => void;
    labelTranslationKey?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: property of an exported interface, see #161
    labelContent?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: property of an exported interface, see #161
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
    selector: 'puibe-dropdown-button',
    templateUrl: './dropdown-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CommonModule,
        PuibeButtonDirective,
        PuibeIconArrowComponent,
        CdkMenu,
        CdkMenuItem,
        CdkMenuTrigger,
        TranslatePipe,
    ],
})
export class PuibeDropdownButtonComponent implements AfterViewInit, AfterContentChecked, OnDestroy {
    private _menuMinWidthSubject = new BehaviorSubject<string>('');
    private _buttonPaddingLeftPxSubject = new BehaviorSubject<number>(0);
    private _buttonPaddingRightPxSubject = new BehaviorSubject<number>(0);

    public readonly uniqueId = nextUniqueId++;
    public readonly uniqueIdTrigger = `dropdown-trigger-${this.uniqueId}`;
    public readonly menuMinWidth$ = this._menuMinWidthSubject.asObservable();
    public readonly buttonPaddingLeftPx$ = this._buttonPaddingLeftPxSubject.asObservable();
    public readonly buttonPaddingRightPx$ = this._buttonPaddingRightPxSubject.asObservable();

    @ViewChild('triggerButton', { static: true })
    public triggerButton: ElementRef;

    @Input()
    public options: DropdownMenuOption[];

    @Input()
    public hideArrows = false;

    @Input()
    public size: Size = 'large';

    @Input()
    public menuPositions: ConnectedPosition[];

    @Input()
    public menuAlignment: 'left' | 'right' = 'left';

    @Output()
    public menuOpen: EventEmitter<void> = new EventEmitter<void>();

    @Output()
    public menuClose: EventEmitter<void> = new EventEmitter<void>();

    // CdkMenu menu should handle this aria state, but it doesn't set to false when closing via click outside of menu, so we do it manually
    public isExpanded = false;

    constructor(private _router: Router) {}

    public ngAfterViewInit(): void {
        this.computeMenuStyles();
    }

    public ngAfterContentChecked(): void {
        this.computeMenuStyles();
    }

    public ngOnDestroy() {
        this._menuMinWidthSubject.complete();
        this._buttonPaddingLeftPxSubject.complete();
        this._buttonPaddingRightPxSubject.complete();
    }

    public handleOpen(): void {
        // Emitted before the menu is attached: measure the button now, so the menu is rendered with its final min width and
        // padding. The menu overlay measures its size once to position itself (and to push itself into the viewport on
        // small screens), and the values computed during the last change detection may be outdated.
        this.computeMenuStyles();
        this.menuOpen.emit();
        this.isExpanded = true;
    }

    public handleClose(): void {
        this.menuClose.emit();
        this.isExpanded = false;
    }

    public handleMenuItemTriggered(option: DropdownMenuOption): void {
        if (option.onClickHandler) {
            option.onClickHandler(option);
        }

        // setting on button directly is not compatible with cdkMenuItem
        if (option.routerLink) {
            this._router.navigate([option.routerLink], { queryParams: option.queryParams });
        }
    }

    public getMenuPositions(): ConnectedPosition[] {
        if (this.menuPositions) {
            return this.menuPositions;
        }

        switch (this.menuAlignment) {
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
        if (this.triggerButton == null) {
            return;
        }

        this._menuMinWidthSubject.next(`${this.triggerButton.nativeElement.clientWidth}px`);

        const computedStyles = window.getComputedStyle(this.triggerButton.nativeElement);
        this._buttonPaddingLeftPxSubject.next(parseInt(computedStyles.paddingLeft));
        this._buttonPaddingRightPxSubject.next(parseInt(computedStyles.paddingRight));
    }
}
