import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { appConfig } from './app.config';

@Component({
    selector: 'app-inventory',
    imports: [RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0', '[style.--inventory-limit]': 'heightLimit()' },
    template: `
        @if (bridge.error()) {
            <p role="alert">The host connection ended.</p>
        } @else if (!bridge.connected()) {
            <p role="status">Connecting to the host…</p>
        }
        <router-outlet />
    `,
})
class InventoryApp {
    protected readonly bridge = inject(PuiMcpAppBridge);
    protected readonly heightLimit = computed(() => {
        const dimensions = this.bridge.hostContext().containerDimensions;
        if (!dimensions) return null;
        const height = 'height' in dimensions ? dimensions.height : dimensions.maxHeight;
        return height && Number.isFinite(height) && height > 0 ? height + 'px' : null;
    });
}

void bootstrapApplication(InventoryApp, appConfig);
