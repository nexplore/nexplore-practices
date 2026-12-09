import { A11yModule } from '@angular/cdk/a11y';
import { CdkPortalOutlet, ComponentPortal, ComponentType, Portal, PortalModule } from '@angular/cdk/portal';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    input,
    model,
    output,
    signal,
    ViewEncapsulation,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';

/** Duration of `pui-anim-slide-out` in tailwind.css */
const LEAVE_ANIMATION_MS = 300;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-overlay-panel',
    imports: [CdkPortalOutlet, PortalModule, PuiIconCloseComponent, A11yModule, TranslateModule],
    templateUrl: './side-overlay-panel.component.html',
    styles: [
        `
            @reference '../../styles.css';
            :where(pui-side-overlay-panel) {
                @apply h-full w-full;
            }
        `,
    ],
    encapsulation: ViewEncapsulation.None,
})
export class PuiSideOverlayPanelComponent {
    /** Whether the panel is shown. Set to `false` by `close()`, which plays the leave animation and then emits `closed`. */
    public readonly isOpenSignal = model<boolean>(true);
    public readonly titleSignal = input<string>('');

    readonly closed = output<void>();

    protected readonly portal = signal<Portal<unknown> | null>(null);

    public loadContent(content: ComponentType<unknown>) {
        this.portal.set(new ComponentPortal(content));
    }

    constructor() {
        let wasOpen = false;
        effect(() => {
            const isOpen = this.isOpenSignal();
            if (wasOpen && !isOpen) {
                // The panel stays in the DOM while its leave animation (pui-anim-slide-out) plays
                setTimeout(() => this.closed.emit(), LEAVE_ANIMATION_MS);
            }
            wasOpen = isOpen;
        });
    }

    public close() {
        this.isOpenSignal.set(false);
    }
}
