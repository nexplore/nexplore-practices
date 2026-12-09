import { CdkOverlayOrigin, ConnectedPosition, Overlay, OverlayModule, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    input,
    signal,
    TemplateRef,
    viewChild,
    ViewContainerRef,
} from '@angular/core';

type TooltipDirection = 'top' | 'bottom' | 'left' | 'right';

const OVERLAY_POSITIONS: { [K in TooltipDirection]: ConnectedPosition } = {
    top: {
        originX: 'center',
        originY: 'top',
        overlayX: 'center',
        overlayY: 'bottom',
        offsetY: -12,
    },
    bottom: {
        originX: 'center',
        originY: 'bottom',
        overlayX: 'center',
        overlayY: 'top',
        offsetY: 12,
    },
    left: {
        originX: 'start',
        originY: 'center',
        overlayX: 'end',
        overlayY: 'center',
        offsetX: -12,
    },
    right: {
        originX: 'end',
        originY: 'center',
        overlayX: 'start',
        overlayY: 'center',
        offsetX: 12,
    },
};

let nextUniqueId = 0;

@Component({
    selector: 'pui-tooltip-button',
    imports: [OverlayModule],
    templateUrl: './tooltip.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'inline-flex align-middle',
        '(document:keydown.escape)': 'close()',
    },
})
export class PuiTooltipButtonComponent {
    private readonly _document = inject(DOCUMENT);
    private readonly _overlayService = inject(Overlay);
    private readonly _viewContainerRef = inject(ViewContainerRef);

    public readonly ariaLabel = input('More information');
    public readonly overlayMaxWidthClass = input('max-w-md');

    private readonly _origin = viewChild.required(CdkOverlayOrigin);
    private readonly _tooltipTemplate = viewChild.required(TemplateRef<unknown>);

    protected readonly tooltipId = `pui-tooltip-${nextUniqueId++}`;
    protected readonly arrowClass = signal('arrowtip-bottom arrowtip-center');
    protected readonly isOpen = signal(false);

    private _overlayRef: OverlayRef | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => this._overlayRef?.dispose());
    }

    public toggle() {
        if (this._overlayRef?.hasAttached()) {
            this.close();
            return;
        }

        const overlayRef = this._getOrCreateOverlayRef();
        overlayRef.attach(new TemplatePortal(this._tooltipTemplate(), this._viewContainerRef));
        this.isOpen.set(true);
        this._setOverlayDirection(overlayRef);
    }

    public close() {
        this._overlayRef?.detach();
        this.isOpen.set(false);
    }

    private _getOrCreateOverlayRef(): OverlayRef {
        if (!this._overlayRef) {
            const overlayRef = this._overlayService.create({
                hasBackdrop: true,
                backdropClass: 'cdk-overlay-transparent-backdrop',
                positionStrategy: this._createPositionStrategy('top'),
                scrollStrategy: this._overlayService.scrollStrategies.close(),
            });

            // The overlay ref completes these streams when disposed
            overlayRef.backdropClick().subscribe(() => this.close());
            overlayRef.detachments().subscribe(() => this.isOpen.set(false));
            this._overlayRef = overlayRef;
        }

        return this._overlayRef;
    }

    private _setOverlayDirection(overlayRef: OverlayRef) {
        const direction = this._findOverlayDirection(overlayRef);
        this.arrowClass.set(getArrowClass(direction));
        overlayRef.updatePositionStrategy(this._createPositionStrategy(direction));
        overlayRef.updatePosition();
    }

    private _createPositionStrategy(direction: TooltipDirection) {
        return this._overlayService
            .position()
            .flexibleConnectedTo(this._origin().elementRef)
            .withFlexibleDimensions(true)
            .withPush(true)
            .withGrowAfterOpen(true)
            .withPositions([OVERLAY_POSITIONS[direction]]);
    }

    private _findOverlayDirection(overlayRef: OverlayRef): TooltipDirection {
        const defaultWindow = this._document.defaultView;
        if (!defaultWindow) {
            return 'top';
        }

        const { top, left, width, height } = this._origin().elementRef.nativeElement.getBoundingClientRect();
        const { width: overlayWidth, height: overlayHeight } = overlayRef.overlayElement.getBoundingClientRect();
        const spaceTop = top;
        const spaceLeft = left;
        const spaceRight = defaultWindow.innerWidth - (spaceLeft + width);
        const spaceBottom = defaultWindow.innerHeight - (spaceTop + height);

        if (spaceTop >= overlayHeight) {
            return 'top';
        }

        if (spaceBottom >= overlayHeight) {
            return 'bottom';
        }

        if (spaceRight >= overlayWidth) {
            return 'right';
        }

        if (spaceLeft >= overlayWidth) {
            return 'left';
        }

        return 'top';
    }
}

function getArrowClass(direction: TooltipDirection): string {
    return {
        top: 'arrowtip-bottom arrowtip-center',
        bottom: 'arrowtip-top arrowtip-center',
        left: 'arrowtip-right arrowtip-center',
        right: 'arrowtip-left arrowtip-center',
    }[direction];
}
