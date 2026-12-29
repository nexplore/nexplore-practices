import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { appConfig } from './app.config';

@Component({
    selector: 'app-tool-view',
    imports: [RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'block min-w-0',
        '[style.--tool-view-limit]': 'heightLimit()',
        '(document:keydown.escape)': 'onEscape($event)',
    },
    template: `
        @if (bridge.error()) {
            <p role="alert">The host connection ended.</p>
        } @else if (!bridge.connected()) {
            <p role="status">Connecting to the host…</p>
        }
        <router-outlet />
    `,
})
class ToolViewApp {
    protected readonly bridge = inject(PuiMcpAppBridge);
    protected onEscape(event: Event) {
        if (event instanceof KeyboardEvent && !event.defaultPrevented && !event.repeat && !event.isComposing)
            void this.bridge.requestInline();
    }
    protected readonly heightLimit = computed(() => {
        const dimensions = this.bridge.hostContext().containerDimensions;
        if (!dimensions) return null;
        const height = 'height' in dimensions ? dimensions.height : dimensions.maxHeight;
        return height && Number.isFinite(height) && height > 0 ? height + 'px' : null;
    });
}

void bootstrapApplication(ToolViewApp, appConfig);
