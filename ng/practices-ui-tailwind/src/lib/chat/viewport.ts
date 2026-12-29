import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';

/** Watches the content, including a resizing embedded view. Scrolling up releases the tail. */
@Directive({
    selector: '[puiChatViewport]',
    exportAs: 'puiChatViewport',
    host: {
        class: 'pui-chat-log',
        role: 'log',
        tabindex: '0',
        'aria-live': 'off',
        '[attr.aria-label]': "label('Practices.Chat_log')",
        '(scroll)': 'measure()',
    },
})
export class PuiChatViewportDirective {
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly destroy = inject(DestroyRef);
    private readonly following = signal(true);
    private readonly height = signal(0);
    private lastTop = 0;
    readonly atBottom = this.following.asReadonly();
    /** Less than a usable embedded view plus its controls and follow-up text. */
    readonly compact = computed(() => {
        const height = this.height();
        if (!height) return false;
        const root = this.element.ownerDocument.documentElement;
        return height < 18 * (Number.parseFloat(getComputedStyle(root).fontSize) || 16);
    });
    protected readonly label = injectLabel();
    constructor() {
        afterNextRender(() => {
            const follow = () => {
                const height = this.element.clientHeight;
                if (height) this.height.set(height);
                if (this.following()) this.toBottom();
                else this.measure();
            };
            const size = new ResizeObserver(follow);
            const observe = () => {
                size.disconnect();
                size.observe(this.element);
                for (const child of Array.from(this.element.children)) size.observe(child);
                follow();
            };
            const children = new MutationObserver((mutations) => {
                // Opening a disclosure or editor should keep that control in view, even at the tail.
                if (
                    mutations.some(
                        (change) =>
                            change.type === 'attributes' &&
                            (change.target instanceof HTMLDetailsElement ||
                                change.attributeName === 'data-collapsed' ||
                                change.attributeName === 'data-editing')
                    )
                ) {
                    this.measure(true);
                }
                if (mutations.some((change) => change.type === 'childList' && change.target === this.element))
                    observe();
            });
            children.observe(this.element, {
                childList: true,
                subtree: true,
                attributeFilter: ['open', 'data-collapsed', 'data-editing'],
            });
            observe();
            this.destroy.onDestroy(() => {
                size.disconnect();
                children.disconnect();
            });
        });
    }
    measure(disclosure = false) {
        const { scrollHeight, clientHeight, scrollTop } = this.element;
        if (!clientHeight) return;
        // A scroll event can arrive after more output has been painted. Only a move
        // away from the tail (or inspecting details) should release automatic following.
        if (scrollHeight - clientHeight - scrollTop <= 4) this.following.set(true);
        else if (disclosure || scrollTop < this.lastTop) this.following.set(false);
        this.lastTop = scrollTop;
    }
    toBottom() {
        this.element.scrollTop = this.element.scrollHeight;
        this.lastTop = this.element.scrollTop;
        this.following.set(true);
    }
    focus() {
        this.element.focus({ preventScroll: true });
    }
}

@Component({
    selector: 'pui-chat-viewport',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChatViewportDirective, PuiButtonDirective, PuiIconComponent],
    host: { class: 'pui-chat-viewport' },
    template: `
        <div puiChatViewport #log="puiChatViewport">
            <div><ng-content /></div>
        </div>
        @if (!log.atBottom()) {
            <button
                puiButton
                size="small"
                type="button"
                [title]="label('Practices.Chat_latest')"
                (click)="log.toBottom(); log.focus()"
            >
                <pui-icon name="arrow-right" direction="down" size="xs" /><span class="sr-only">{{
                    label('Practices.Chat_latest')
                }}</span>
            </button>
        }
    `,
})
export class PuiChatViewportComponent {
    protected readonly label = injectLabel();
    private readonly log = viewChild(PuiChatViewportDirective);
    readonly compact = computed(() => this.log()?.compact() ?? false);

    toBottom() {
        this.log()?.toBottom();
    }
    focus() {
        this.log()?.focus();
    }
}
