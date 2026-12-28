import {
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    ElementRef,
    inject,
    input,
    model,
} from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiPaneGroupComponent, PuiPaneHandleComponent } from '../panes/panes';
import { PuiObserveSizeDirective } from '../util/observe-size.directive';

export type PuiChatPlacement = 'flyout' | 'sidebar';
export type PuiChatLayout = PuiChatPlacement | 'page' | 'minimized';

const defaultWidth = 28;
const handleWidth = 0.75;
const minimumWidth = 22;

/** Work in rem, like the shell. A smaller window constrains, but never overwrites, the user's choice. */
export function chatPaneSizes(width: number, preferred: number) {
    const available = Math.max(1, width - handleWidth);
    const widest = Math.min(42, available * 0.45);
    const narrowest = Math.min(minimumWidth, widest);
    const ratio = (size: number) => 1 - Math.min(widest, Math.max(narrowest, size)) / available;
    return {
        canPin: widest >= minimumWidth,
        minimum: ratio(widest),
        maximum: ratio(narrowest),
        reset: ratio(defaultWidth),
        ratio: ratio(Number.isFinite(preferred) ? preferred : defaultWidth),
        available,
    };
}

/** The host owns navigation and placement. Sizing is independent of a conversation or model. */
@Directive({
    selector: '[puiChatLayout]',
    exportAs: 'puiChatLayout',
    hostDirectives: [PuiObserveSizeDirective],
    host: {
        class: 'pui-chat-layout',
        '[attr.data-layout]': 'displayMode()',
        '[style.--pui-chat-handle.rem]': 'handleWidth',
    },
})
export class PuiChatLayoutDirective {
    readonly mode = input.required<PuiChatLayout>({ alias: 'puiChatLayout' });
    /** Preferred sidebar width in rem. */
    readonly sidebarWidth = model(defaultWidth);
    protected readonly handleWidth = handleWidth;
    private readonly width = inject(PuiObserveSizeDirective).width;
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.ownerDocument.documentElement;
    private readonly widthInRem = computed(() => {
        const width = this.width();
        if (!width) return 80;
        return width / (Number.parseFloat(getComputedStyle(this.root).fontSize) || 16);
    });
    readonly sizes = computed(() => chatPaneSizes(this.widthInRem(), this.sidebarWidth()));

    /** A narrow container temporarily floats a pinned chat without changing the host's preference. */
    readonly canPin = computed(() => this.sizes().canPin);
    readonly displayMode = computed(() => (this.mode() === 'sidebar' && !this.canPin() ? 'flyout' : this.mode()));

    resize(ratio: number) {
        if (this.displayMode() !== 'sidebar' || !Number.isFinite(ratio)) return;
        const { minimum, maximum, available } = this.sizes();
        this.sidebarWidth.set((1 - Math.max(minimum, Math.min(maximum, ratio))) * available);
    }
}

@Component({
    selector: 'pui-chat-workspace',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-workspace' },
    hostDirectives: [
        {
            directive: PuiChatLayoutDirective,
            inputs: ['puiChatLayout: mode', 'sidebarWidth'],
            outputs: ['sidebarWidthChange'],
        },
    ],
    imports: [PuiPaneGroupComponent, PuiPaneHandleComponent],
    template: `
        @let sizes = layout.sizes();
        <pui-pane-group
            [minimum]="sizes.minimum"
            [maximum]="sizes.maximum"
            [resetRatio]="sizes.reset"
            [ratio]="sizes.ratio"
            (ratioChange)="layout.resize($event)"
        >
            <div class="pui-chat-pages"><ng-content /></div>
            @if (layout.displayMode() === 'sidebar') {
                <pui-pane-handle
                    [title]="label('Practices.Chat_resize')"
                    [attr.aria-description]="label('Practices.Chat_resize')"
                />
            }
            <ng-content select="[slot=chat]" />
        </pui-pane-group>
    `,
})
export class PuiChatWorkspaceComponent {
    protected readonly layout = inject(PuiChatLayoutDirective);
    readonly canPin = this.layout.canPin;
    readonly displayMode = this.layout.displayMode;
    protected readonly label = injectLabel();
}
