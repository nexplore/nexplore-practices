import { A11yModule } from '@angular/cdk/a11y';
import { CdkPortalOutlet, ComponentPortal, ComponentType } from '@angular/cdk/portal';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    input,
    output,
    viewChild,
    ViewEncapsulation,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';

const SLIDE_DURATION_MS = 300;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-overlay-panel',
    imports: [CdkPortalOutlet, PuiIconCloseComponent, A11yModule, TranslateModule],
    templateUrl: './side-overlay-panel.component.html',
    styles: [
        `
            @reference '../../styles.css';
            :where(pui-side-overlay-panel) {
                @apply h-full w-full;
            }

            .pui-side-overlay-panel-enter {
                animation: pui-side-overlay-panel-slide-in ${SLIDE_DURATION_MS}ms ease-in;
            }

            @keyframes pui-side-overlay-panel-slide-in {
                from {
                    transform: translateX(100%);
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .pui-side-overlay-panel-enter {
                    animation: none;
                }
            }
        `,
    ],
    encapsulation: ViewEncapsulation.None,
})
export class PuiSideOverlayPanelComponent {
    readonly title = input<string>('');

    /** The component to render as content of the panel. */
    readonly content = input<ComponentType<unknown> | null>(null);

    /** Emits after `close()` has played the leave animation. */
    readonly closed = output<void>();

    protected readonly portal = computed(() => {
        const content = this.content();
        return content ? new ComponentPortal(content) : null;
    });

    private readonly _panel = viewChild.required<ElementRef<HTMLElement>>('panel');

    /** Plays the leave animation, then emits `closed`. */
    public close() {
        const panel = this._panel().nativeElement;
        const reduceMotion = panel.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const animation =
            reduceMotion || typeof panel.animate !== 'function'
                ? null
                : panel.animate([{ transform: 'translateX(0%)' }, { transform: 'translateX(100%)' }], {
                      duration: SLIDE_DURATION_MS,
                      easing: 'ease-out',
                      fill: 'forwards',
                  });

        (animation?.finished ?? Promise.resolve()).then(() => this.closed.emit());
    }
}
