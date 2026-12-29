import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import {
    PuiAgentOriginDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiIconComponent,
} from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge, PuiToolPrefillDirective } from '@nexplore/practices-ui-tailwind/mcp-app';
import { filterStock, listInventory, stockSummary } from './inventory.tool';

@Component({
    selector: 'app-inventory-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormField,
        PuiToolPrefillDirective,
        PuiAgentOriginDirective,
        PuiFormFieldComponent,
        PuiInputDirective,
        PuiIconComponent,
    ],
    host: { class: 'inventory-view' },
    styleUrl: './inventory-view.css',
    template: `
        <header>
            <div>
                <h2 puiAgentOrigin="agent-mcp">Inventory</h2>
                @if (summary(); as totals) {
                    <span role="status">
                        <span>{{ totals.products }} {{ totals.products === 1 ? 'product' : 'products' }}</span>
                        · {{ totals.units }} {{ totals.units === 1 ? 'unit' : 'units' }}
                    </span>
                }
            </div>
            <div class="search">
                <pui-form-field [hideOptional]="true">
                    <input
                        type="search"
                        aria-label="Filter these products"
                        placeholder="Filter these products"
                        puiInput
                        [formField]="fields.query"
                        puiToolPrefill="query"
                    />
                </pui-form-field>
                <pui-icon name="search" size="xs" />
            </div>
        </header>
        @if (rows(); as items) {
            <div class="products">
                <table aria-label="Inventory">
                    <thead>
                        <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Stock</th>
                            <th scope="col">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (row of items; track row.id) {
                            <tr>
                                <th scope="row">{{ row.name }}</th>
                                <td>{{ row.stock }}</td>
                                <td>
                                    <span [attr.data-status]="row.status">{{ row.status }}</span>
                                </td>
                            </tr>
                        } @empty {
                            <tr>
                                <td colspan="3">No matches. Try a different product name.</td>
                            </tr>
                        }
                    </tbody>
                </table>
            </div>
        } @else if (bridge.toolResult()) {
            <p role="alert">The inventory response is invalid.</p>
        }
    `,
})
export class InventoryView {
    protected readonly bridge = inject(PuiMcpAppBridge);
    readonly fields = form(signal({ query: '' }), (path) => validateStandardSchema(path, listInventory.input));
    protected readonly rows = computed(() => {
        const parsed = listInventory.output?.['~standard'].validate(this.bridge.toolResult()?.structuredContent);
        if (!parsed || parsed instanceof Promise || parsed.issues) return undefined;
        return filterStock(parsed.value.items, this.fields.query().value());
    });
    protected readonly summary = computed(() => {
        const rows = this.rows();
        return rows && stockSummary(rows);
    });
}
