import { CdkMenuModule } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
    PuiActionRegistry,
    PuiActionOrigin,
    PuiAgentActivityComponent,
    PuiAgentOriginDirective,
    PuiButtonDirective,
    PuiInputDirective,
    PuiFormFieldComponent,
    PuiLabelDirective,
    PuiToolbarActionComponent,
    PuiToolbarComponent,
    injectLabel,
} from '@nexplore/practices-ui-tailwind';
import { appToolAction } from '@nexplore/practices-ui-tailwind/agent';
import { webMcpContext } from '@nexplore/practices-ui-tailwind/agent/webmcp';
import { browserTools } from './generated/browser-tools';
import { InventoryRow, listInventory } from './inventory.tool';
import { webMcpEnabled } from './shared';

@Component({
    selector: 'app-agent-actions',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CdkMenuModule,
        FormField,
        RouterLink,
        PuiAgentActivityComponent,
        PuiAgentOriginDirective,
        PuiButtonDirective,
        PuiInputDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiToolbarActionComponent,
        PuiToolbarComponent,
    ],
    host: { class: 'grid min-w-0 gap-5' },
    template: `
        <section class="grid gap-3">
            <h2>Inventory workshop</h2>
            <p>
                The list and publication tools share one filter. Try <kbd>G I</kbd> or <kbd>G P</kbd> outside the field,
                or search for “inventory” in the command palette. Publication affects a temporary copy only.
            </p>
            <pui-form-field
                ><label puiLabel>Product name</label
                ><input puiInput [formField]="fields.query" placeholder="All products"
            /></pui-form-field>
            @if (fields.query().invalid()) {
                <p role="alert">Enter at most 40 characters.</p>
            }
            <div class="flex flex-wrap items-center gap-2">
                <pui-toolbar titleKey="Inventory">
                    @for (action of toolbar(); track action.id) {
                        <pui-toolbar-action
                            [label]="action.title"
                            [disabled]="fields().invalid()"
                            (triggered)="registry.trigger(action)"
                        />
                    }
                </pui-toolbar>
                <button puiButton [cdkMenuTriggerFor]="menu">Inventory menu</button>
                <ng-template #menu>
                    <div cdkMenu class="pui-split-menu">
                        @for (action of menuEntries(); track action.id) {
                            <button
                                cdkMenuItem
                                [cdkMenuItemDisabled]="fields().invalid()"
                                (cdkMenuItemTriggered)="registry.trigger(action)"
                            >
                                {{ label(action.title) }} · {{ action.shortcut }}
                            </button>
                        }
                    </div>
                </ng-template>
            </div>
            @if (error()) {
                <p role="alert">{{ error() }}</p>
            }
            @if (result(); as data) {
                @let rows = data.items;
                <section [puiAgentOrigin]="data.origin" class="grid gap-2">
                    <h3>{{ rows.length }} matching {{ rows.length === 1 ? 'product' : 'products' }}</h3>
                    <ul class="grid gap-2 sm:grid-cols-2">
                        @for (row of rows; track row.id) {
                            <li class="border-border flex justify-between gap-2 border-b py-1">
                                <span>{{ row.name }}</span><span class="text-muted-foreground"
                                    >{{ row.stock }} in stock</span
                                >
                            </li>
                        }
                    </ul>
                </section>
            }
        </section>
        <section class="border-border rounded-surface-md grid gap-3 border p-4">
            <h2>Browser assistant</h2>
            <p>Only these inventory tools are offered while this page is open. You choose which rows to approve.</p>
            @if (!available) {
                <p role="status">This browser does not expose document.modelContext. The toolbar still works.</p>
            }
            <button
                puiButton
                class="justify-self-start"
                [disabled]="!available"
                [attr.aria-pressed]="enabled()"
                (click)="toggle()"
            >
                {{ enabled() ? 'Disable WebMCP' : 'Enable WebMCP' }}
            </button>
            <a routerLink="/mcp-app" class="underline">Preview the MCP app views</a>
        </section>
        <section class="grid gap-2">
            <h2>Action history</h2>
            <pui-agent-activity />
        </section>
    `,
})
export class AgentActions {
    readonly available = !!webMcpContext(inject(DOCUMENT));
    readonly enabled = webMcpEnabled;
    readonly registry = inject(PuiActionRegistry);
    readonly label = injectLabel();
    readonly fields = form(signal({ query: '' }), (path) => validateStandardSchema(path, listInventory.input));
    readonly result = signal<{ items: InventoryRow[]; origin: PuiActionOrigin } | undefined>(undefined);
    readonly error = signal('');
    readonly toolbar = computed(() => this.registry.forSurface('toolbar').filter((item) => item.group === 'Inventory'));
    readonly menuEntries = computed(() =>
        this.registry.forSurface('menu').filter((item) => item.group === 'Inventory')
    );

    constructor() {
        const destroy = inject(DestroyRef);
        destroy.onDestroy(() => this.enabled.set(false));
        for (const tool of browserTools) {
            const action = appToolAction(tool, () => this.fields().value());
            destroy.onDestroy(
                this.registry.register({
                    ...action,
                    run: async (input, context) => {
                        this.error.set('');
                        try {
                            const result = await action.run(input, context);
                            context.signal.throwIfAborted();
                            if (tool === listInventory)
                                this.result.set({
                                    items: (result as { items: InventoryRow[] }).items,
                                    origin: context.origin,
                                });
                            return result;
                        } catch (error) {
                            if (!context.signal.aborted)
                                this.error.set('No matching inventory. Clear the filter and try again.');
                            throw error;
                        }
                    },
                })
            );
        }
    }
    toggle() {
        if (this.available) this.enabled.update((value) => !value);
    }
}
