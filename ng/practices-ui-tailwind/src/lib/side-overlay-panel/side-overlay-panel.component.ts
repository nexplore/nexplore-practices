import { animate, AnimationEvent, state, style, transition, trigger } from '@angular/animations';
import { A11yModule } from '@angular/cdk/a11y';
import { CdkPortalOutlet, ComponentPortal, ComponentType, Portal, PortalModule } from '@angular/cdk/portal';
import { Component, input, model, output, signal, ViewEncapsulation } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';

@Component({
    selector: 'pui-side-overlay-panel',
    standalone: true,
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
    animations: [
        trigger('slideInOut', [
            state('in', style({ transform: 'translateX(0%)' })),
            transition(':enter', [style({ transform: 'translateX(100%)' }), animate('300ms ease-in')]),
            transition(':leave', [animate('300ms ease-out', style({ transform: 'translateX(100%)' }))]),
        ]),
    ],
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

    public close() {
        this.isOpenSignal.set(false);
    }

    protected onAnimationDone(event: AnimationEvent) {
        if (event.toState === 'void') {
            this.closed.emit();
        }
    }
}
