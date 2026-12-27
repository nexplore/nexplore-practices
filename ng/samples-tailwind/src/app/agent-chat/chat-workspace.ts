import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    ElementRef,
    inject,
    viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiButtonDirective, PuiIconComponent } from '@nexplore/practices-ui-tailwind';
import { Related } from '../guide/related';
import { AgentChat } from './agent-chat';
import { ChatLayout } from './chat-layout';

@Component({
    selector: 'app-chat-workspace',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'chat-workspace', '[attr.data-chat]': 'layout.mode()' },
    imports: [AgentChat, PuiButtonDirective, PuiIconComponent, RouterLink, Related],
    templateUrl: './chat-workspace.component.html',
    styleUrl: './chat-workspace.css',
})
export class ChatWorkspace {
    readonly layout = inject(ChatLayout);
    private readonly doc = inject(DOCUMENT);
    private readonly conversation = viewChild.required<ElementRef<HTMLElement>>('conversation');

    constructor() {
        afterRenderEffect(() => {
            const mode = this.layout.mode();
            if (mode === 'minimized') return;
            this.conversation().nativeElement.focus({ preventScroll: true });
            if (mode === 'page') this.doc.documentElement.scrollTop = 0;
        });
    }

    minimize() {
        this.layout.minimize();
        this.doc.getElementById('agent-chat-launcher')?.focus();
    }

    onEscape(event: KeyboardEvent) {
        if (this.layout.mode() !== 'panel' || event.defaultPrevented || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        this.minimize();
    }
}
