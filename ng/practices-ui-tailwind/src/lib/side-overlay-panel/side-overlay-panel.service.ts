import { DialogConfig } from '@angular/cdk/dialog';
import { Overlay, OverlayConfig, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal, ComponentType } from '@angular/cdk/portal';
import { inject, Injectable, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { PuiSideOverlayPanelComponent } from './side-overlay-panel.component';

export type PuiSideOverlayPanelOptions = {
    title?: string;
    titleKey?: string;
    content?: ComponentType<unknown>;
    dialogConfig?: DialogConfig;
};

@Injectable({ providedIn: 'root' })
export class PuiSideOverlayPanelService {
    private readonly _translateService = inject(TranslateService);
    private readonly _overlay = inject(Overlay);

    private _overlayRef: OverlayRef | null = null;
    private _panelInstance: PuiSideOverlayPanelComponent | null = null;
    private readonly _isOpen = signal(false);

    /**
     * Indicates whether a side overlay panel is currently open.
     *
     * Useful for conditional logic, guards, or template binding.
     *
     * Usage example:
     * ```ts
     * if (this.sideOverlayService.isOpen()) {
     *   // Maybe prevent reopening
     * }
     * ```
     */
    readonly isOpen = this._isOpen.asReadonly();

    /**
     * Opens a side overlay panel, anchored to the right of the screen, with the given title and content component.
     *
     * If a panel is already open, it gets closed first. The panel closes on Escape, on backdrop click,
     * via its close button or via `closeOpenPanel()`, and gets disposed after its leave animation.
     *
     * - `title`: The panel header text (or `titleKey` for a translation key)
     * - `content`: (Optional) Angular component to render inside the panel
     * - `dialogConfig`: (Optional) Overlay config values overriding the default layout
     *
     * ```ts
     * this.sideOverlayService.open({ titleKey: 'Settings', content: SettingsComponent });
     * ```
     *
     * @returns The active `OverlayRef` instance for additional control if needed.
     */
    public open(options: PuiSideOverlayPanelOptions): OverlayRef {
        if (this._overlayRef || this._panelInstance) {
            this._close();
        }

        const { title, titleKey, content, dialogConfig } = options;

        this._overlayRef = this._overlay.create(this._createOverlayConfig(dialogConfig));

        const overlayRef = this._overlayRef;
        this._isOpen.set(true);
        const panelRef = overlayRef.attach(new ComponentPortal(PuiSideOverlayPanelComponent));
        const panelInstance = panelRef.instance;
        this._panelInstance = panelInstance;

        if (titleKey) {
            panelRef.setInput('title', this._translateService.instant(titleKey));
        } else if (title) {
            panelRef.setInput('title', title);
        }

        if (content) {
            panelRef.setInput('content', content);
        }

        // The overlay completes these streams and destroys the panel (with its output) when it gets disposed
        overlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                panelInstance.close();
            }
        });
        overlayRef.backdropClick().subscribe(() => panelInstance.close());
        // E.g. `disposeOnNavigation` detaches the overlay without going through the panel
        overlayRef.detachments().subscribe(() => {
            if (this._overlayRef === overlayRef) {
                this._overlayRef = null;
                this._panelInstance = null;
                this._isOpen.set(false);
            }
        });
        panelInstance.closed.subscribe(() => {
            if (this._overlayRef === overlayRef) {
                this._close();
            }
        });

        return this._overlayRef;
    }

    /**
     * Closes the currently displayed overlay panel by calling the internal panel component’s `close()` method.
     *
     * This method does **not** directly dispose of the overlay or reset internal references. Instead, it triggers
     * the close lifecycle of the panel component, which typically results in emitting the `closed` event.
     * That event then leads to a full teardown via the `close()` method.
     *
     * This is useful when you want to close the panel in a way that respects animations or emits lifecycle events.
     *
     * Usage example:
     * ```ts
     * this.sideOverlayService.closeOpenPanel();
     * ```
     *
     * > Will safely do nothing if no panel is currently open.
     */
    public closeOpenPanel() {
        this._panelInstance?.close();
    }

    private _close() {
        this._overlayRef?.dispose();
        this._overlayRef = null;
        this._panelInstance = null;
        this._isOpen.set(false);
    }

    private _createOverlayConfig(dialogConfig?: DialogConfig): OverlayConfig {
        return {
            hasBackdrop: true,
            backdropClass: 'bg-transparent',
            positionStrategy: this._overlay.position().global().right('0').top('0'),
            height: '100vh',
            width: '40%',
            maxWidth: '600px',
            minWidth: '500px',
            scrollStrategy: this._overlay.scrollStrategies.reposition(),
            disposeOnNavigation: true,
            ...dialogConfig,
        };
    }
}
