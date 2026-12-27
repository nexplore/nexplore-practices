import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    signal,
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
    readonly atBottom = this.following.asReadonly();
    protected readonly label = injectLabel();
    constructor() {
        afterNextRender(() => {
            const follow = () => {
                if (this.following()) this.toBottom();
            };
            const size = new ResizeObserver(follow);
            const observe = () => {
                size.disconnect();
                size.observe(this.element);
                for (const child of Array.from(this.element.children)) size.observe(child);
                follow();
            };
            const children = new MutationObserver(observe);
            children.observe(this.element, { childList: true });
            observe();
            this.destroy.onDestroy(() => {
                size.disconnect();
                children.disconnect();
            });
        });
    }
    measure() {
        const { scrollHeight, clientHeight, scrollTop } = this.element;
        this.following.set(scrollHeight - clientHeight - scrollTop <= 4);
    }
    toBottom() {
        this.element.scrollTop = this.element.scrollHeight;
        this.following.set(true);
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
            <button puiButton size="small" (click)="log.toBottom()">
                <pui-icon name="chevron-down" size="xs" />{{ label('Practices.Chat_latest') }}
            </button>
        }
    `,
})
export class PuiChatViewportComponent {
    protected readonly label = injectLabel();
}
