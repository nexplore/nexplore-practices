import { CdkMenuModule } from '@angular/cdk/menu';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    DOCUMENT,
    inject,
    linkedSignal,
    signal,
} from '@angular/core';
import { form, FormField, validateStandardSchema } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
    PuiActionRegistry,
    PuiActionOrigin,
    PuiAgentActivityComponent,
    PuiAgentOriginDirective,
    PuiButtonDirective,
    PuiFormFieldComponent,
    PuiLabelDirective,
    PuiIconComponent,
    PuiInputDirective,
    PuiToolbarActionComponent,
    PuiToolbarComponent,
    injectLabel,
} from '@nexplore/practices-ui-tailwind';
import { appToolAction } from '@nexplore/practices-ui-tailwind/agent';
import { webMcpContext } from '@nexplore/practices-ui-tailwind/agent/webmcp';
import { browserTools } from './generated/browser-tools';
import { InventoryRow, listInventory } from './inventory.tool';
import { webMcpEnabled } from './shared';

type InventoryOutcome =
    | { query: string; origin: PuiActionOrigin; items: InventoryRow[] }
    | { query: string; origin: PuiActionOrigin; error: string };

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
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiIconComponent,
        PuiInputDirective,
        PuiToolbarActionComponent,
        PuiToolbarComponent,
    ],
    host: { class: 'agent-actions' },
    styleUrl: './agent-actions.css',
    template: `
        <section class="inventory">
            <header>
                <h2>Inventory</h2>
                <button type="button" class="menu" [cdkMenuTriggerFor]="menu">
                    <pui-icon name="keyboard" size="xs" /> Shortcuts <pui-icon name="chevron-down" size="xs" />
                </button>
            </header>
            <p>Check stock or choose products to publish. Changes stay in this demo.</p>
            <form role="search" (submit)="list($event)">
                <pui-form-field [hideOptional]="true">
                    <label puiLabel>Product name</label>
                    <input puiInput type="search" [formField]="fields.query" placeholder="All products" />
                </pui-form-field>
            </form>
            <div class="tools">
                <pui-toolbar titleKey="Inventory">
                    @for (action of toolbar(); track action.id) {
                        <pui-toolbar-action
                            [label]="action.title"
                            [primary]="action.id === listId"
                            [disabled]="fields().invalid()"
                            (triggered)="registry.trigger(action)"
                        />
                    }
                </pui-toolbar>

                <ng-template #menu>
                    <div cdkMenu class="pui-split-menu" aria-label="Inventory shortcuts">
                        @for (action of menuEntries(); track action.id) {
                            <button
                                cdkMenuItem
                                [cdkMenuItemDisabled]="fields().invalid()"
                                (cdkMenuItemTriggered)="registry.trigger(action)"
                            >
                                {{ label(action.title) }} <kbd>{{ action.shortcut?.toUpperCase() }}</kbd>
                            </button>
                        }
                    </div>
                </ng-template>
            </div>
            @if (outcome(); as data) {
                @if ('error' in data) {
                    <p role="alert" [puiAgentOrigin]="data.origin">{{ data.error }}</p>
                } @else {
                    @let rows = data.items;
                    <section class="matches">
                        <h3 role="status" [puiAgentOrigin]="data.origin">
                            {{ rows.length }} matching {{ rows.length === 1 ? 'product' : 'products' }}
                            @if (data.query) {
                                for “<bdi>{{ data.query }}</bdi
                                >”
                            }
                        </h3>
                        @if (rows.length) {
                            <ul>
                                @for (row of rows; track row.id) {
                                    <li>
                                        <span>{{ row.name }}</span><span>{{ row.stock }} in stock</span>
                                    </li>
                                }
                            </ul>
                        } @else {
                            <p>Try a shorter name.</p>
                        }
                    </section>
                }
                @if ('error' in data || (data.query && !data.items.length)) {
                    <button type="button" puiButton size="small" (click)="showAll()">Show all products</button>
                }
            }
            <a routerLink="/mcp-app">Preview both views <pui-icon name="arrow-right" size="xs" /></a>
        </section>
        <aside>
            <section class="history">
                <h2>Recent activity</h2>
                <pui-agent-activity />
            </section>
            <details class="browser">
                <summary>
                    Browser assistant
                    @if (enabled()) {
                        <span>On</span>
                    }
                    <pui-icon name="chevron-down" size="xs" />
                </summary>
                @if (available) {
                    <p>Let your browser’s assistant use inventory actions on this page. You still approve changes.</p>
                    <button puiButton type="button" [attr.aria-pressed]="enabled()" (click)="toggle()">
                        {{ enabled() ? 'Turn off browser access' : 'Allow browser access' }}
                    </button>
                } @else {
                    <p role="status">Your browser doesn’t support WebMCP. You can use the inventory actions here.</p>
                }
            </details>
        </aside>
    `,
})
export class AgentActions {
    readonly listId = listInventory.name;
    readonly available = !!webMcpContext(inject(DOCUMENT));
    readonly enabled = webMcpEnabled;
    readonly registry = inject(PuiActionRegistry);
    readonly label = injectLabel();
    readonly fields = form(signal({ query: '' }), (path) => validateStandardSchema(path, listInventory.input));
    readonly outcome = linkedSignal<string, InventoryOutcome | undefined>({
        source: () => this.fields.query().value(),
        computation: () => undefined,
    });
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
                        const filter = this.fields.query().value();
                        const query = listInventory.input.parse(input).query.trim();
                        const origin = context.origin;
                        this.outcome.set(undefined);
                        try {
                            const result = await action.run(input, context);
                            context.signal.throwIfAborted();
                            if (tool === listInventory && filter === this.fields.query().value())
                                this.outcome.set({ items: (result as { items: InventoryRow[] }).items, origin, query });
                            return result;
                        } catch (error) {
                            if (!context.signal.aborted && filter === this.fields.query().value())
                                this.outcome.set({
                                    origin,
                                    query,
                                    error: 'No products match that name. Clear the filter or try a shorter name.',
                                });
                            throw error;
                        }
                    },
                })
            );
        }
    }
    showAll() {
        this.fields.query().value.set('');
        this.list();
    }
    list(event?: Event) {
        event?.preventDefault();
        const action = this.toolbar().find((item) => item.id === this.listId);
        if (action && !this.fields().invalid()) this.registry.trigger(action);
    }
    toggle() {
        if (this.available) this.enabled.update((value) => !value);
    }
}
