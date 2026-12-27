import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { appConfig } from './app.config';

@Component({
    selector: 'app-inventory',
    imports: [RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0 p-4' },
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
}

void bootstrapApplication(InventoryApp, appConfig);
