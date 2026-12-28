import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PuiIconComponent } from '@nexplore/practices-ui-tailwind';
import { ChatLayout } from './chat-layout';

@Component({
    selector: 'app-chat-launcher',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'chat-launcher' },
    template: `
        <button
            id="agent-chat-launcher"
            type="button"
            aria-controls="agent-conversation"
            [attr.aria-label]="label()"
            [title]="label()"
            [attr.aria-expanded]="layout.canFloat() ? layout.visible() : null"
            [attr.data-status]="layout.status()"
            (click)="layout.toggle()"
        >
            <pui-icon name="agent-chat" />
            <span>{{ layout.status() === 'approval' && !layout.visible() ? 'Review chat' : 'Chat' }}</span>
        </button>
    `,
    styleUrl: './chat-launcher.css',
})
export class ChatLauncher {
    readonly layout = inject(ChatLayout);
    readonly label = computed(() => {
        if (this.layout.visible()) return 'Hide agent chat';
        switch (this.layout.status()) {
            case 'approval':
                return 'Review chat, approval needed';
            case 'streaming':
            case 'running':
                return 'Resume agent chat, working';
            case 'error':
                return 'Resume agent chat, error';
            default:
                return this.layout.started() ? 'Resume agent chat' : 'Open agent chat';
        }
    });
}
