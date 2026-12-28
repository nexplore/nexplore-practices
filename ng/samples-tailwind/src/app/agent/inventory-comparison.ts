import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PuiButtonDirective } from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { InventoryView } from './inventory-view';
import { listInventory, matching } from './inventory.tool';

// These examples stay local to the comparison card. They never register shortcuts or start a host connection.
@Component({
    selector: 'app-stock-lookup',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective],
    template: `
        <div class="gap-stack-gap flex flex-wrap items-center justify-between">
            <button type="button" puiButton (click)="check()">Check Notebook stock</button>
            <span role="status">
                @if (stock() !== undefined) {
                    {{ stock() }} in stock
                }
            </span>
        </div>
    `,
})
export class StockLookup {
    readonly stock = signal<number | undefined>(undefined);
    async check() {
        const { items } = await listInventory.run(
            { query: 'Notebook' },
            { origin: 'user', signal: new AbortController().signal }
        );
        this.stock.set(items[0]?.stock);
    }
}

@Component({
    selector: 'app-inventory-comparison',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [InventoryView],
    providers: [
        {
            provide: PuiMcpAppBridge,
            useFactory: () => ({
                toolInput: signal({ query: 'book' }),
                toolResult: signal({ structuredContent: { items: matching('book') } }),
            }),
        },
    ],
    template: '<app-inventory-view />',
})
export class InventoryComparison {}
