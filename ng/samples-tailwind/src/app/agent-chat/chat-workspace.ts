import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    DOCUMENT,
    ElementRef,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import {
    PuiChatHeaderComponent,
    PuiChatPlacement,
    PuiChatLayout,
    PuiChatWorkspaceComponent,
    PuiIconComponent,
} from '@nexplore/practices-ui-tailwind';
import { Related } from '../guide/related';
import { AgentChat } from './agent-chat';
import { ChatLayout } from './chat-layout';

@Component({
    selector: 'app-chat-workspace',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'chat-workspace', '[attr.data-chat]': 'layout.mode()' },
    imports: [PuiChatWorkspaceComponent, PuiChatHeaderComponent, AgentChat, PuiIconComponent, Related],
    templateUrl: './chat-workspace.component.html',
    styleUrl: './chat-workspace.css',
})
export class ChatWorkspace {
    readonly layout = inject(ChatLayout);
    private readonly doc = inject(DOCUMENT);
    private readonly conversation = viewChild.required<ElementRef<HTMLElement>>('conversation');
    readonly flyoutSide = signal<'start' | 'end'>('end');
    readonly placements = computed<readonly PuiChatPlacement[]>(() =>
        this.layout.canDock() ? ['flyout', 'sidebar'] : this.layout.canFloat() ? ['flyout'] : []
    );
    private previousControl?: WeakRef<HTMLElement>;

    constructor() {
        let previous: PuiChatLayout | undefined;
        let wasMaximized = false;
        afterRenderEffect(() => {
            const mode = this.layout.mode();
            const before = previous;
            previous = mode;
            const restoring = wasMaximized && !this.layout.maximized();
            wasMaximized = this.layout.maximized();
            if (restoring) {
                this.layout.restoreReadingPosition();
                this.returnToPage();
                return;
            }
            if (mode === 'minimized') return;
            const opener = this.doc.activeElement;
            // Opening the panel is a focus change. Resizing and restoring a preference aren't.
            if (
                mode === 'page' ||
                before === 'page' ||
                (before === 'minimized' &&
                    (opener?.getAttribute('aria-controls') === 'agent-conversation' || opener === this.doc.body))
            ) {
                this.conversation().nativeElement.focus({ preventScroll: true });
            }
            if (mode === 'page') this.doc.documentElement.scrollTop = 0;
        });
    }

    rememberPageControl(event: FocusEvent) {
        const control = event.relatedTarget;
        if (
            control instanceof HTMLElement &&
            control !== this.doc.body &&
            !this.conversation().nativeElement.contains(control)
        ) {
            this.previousControl = new WeakRef(control);
        }
    }

    private returnToPage() {
        const control = this.previousControl?.deref();
        const target = control?.isConnected ? control : this.doc.getElementById('agent-chat-launcher');
        target?.focus({ preventScroll: true });
    }

    minimize() {
        this.layout.minimize();
        this.returnToPage();
    }

    onEscape(event: KeyboardEvent, mode: PuiChatLayout) {
        if (this.layout.page() || event.defaultPrevented || event.isComposing) return;
        if (event.target instanceof Element && event.target.closest('dialog[open][aria-modal=true]')) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.layout.maximized()) {
            this.layout.restore();
        } else if (mode === 'sidebar') {
            this.returnToPage();
        } else {
            this.minimize();
        }
    }
}
