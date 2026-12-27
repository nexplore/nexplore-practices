import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import {
    PuiAgentOriginDirective,
    PuiInputDirective,
    PuiFormFieldComponent,
    PuiLabelDirective,
} from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge, PuiToolPrefillDirective } from '@nexplore/practices-ui-tailwind/mcp-app';
import { listInventory } from './inventory.tool';

@Component({
    selector: 'app-inventory-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormField,
        PuiToolPrefillDirective,
        PuiAgentOriginDirective,
        PuiInputDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
    ],
    host: { class: 'grid min-w-0 gap-3' },
    template: `
        <header puiAgentOrigin="agent-mcp"><h2>Inventory</h2></header>
        <pui-form-field
            ><label puiLabel>Filter these products</label
            ><input puiInput [formField]="fields.query" puiToolPrefill="query"
        /></pui-form-field>
        @if (fields.query().invalid()) {
            <p role="alert">Enter at most 40 characters.</p>
        }
        @if (rows(); as items) {
            <table class="text-sm w-full text-start">
                <caption class="py-2 text-start">
                    {{
                        items.length
                    }}
                    {{
                        items.length === 1 ? 'product' : 'products'
                    }}
                </caption>
                <thead>
                    <tr>
                        <th scope="col" class="text-start">Product</th>
                        <th scope="col" class="text-end">Stock</th>
                        <th scope="col" class="text-end">Status</th>
                    </tr>
                </thead>
                <tbody>
                    @for (row of items; track row.id) {
                        <tr class="border-border border-t">
                            <th scope="row" class="py-2 text-start font-medium">{{ row.name }}</th>
                            <td class="text-end tabular-nums">{{ row.stock }}</td>
                            <td class="text-end">{{ row.status }}</td>
                        </tr>
                    } @empty {
                        <tr>
                            <td colspan="3">No matches.</td>
                        </tr>
                    }
                </tbody>
            </table>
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
        const query = this.fields.query().value().trim().toLowerCase();
        return parsed.value.items.filter((item) => item.name.toLowerCase().includes(query));
    });
}
