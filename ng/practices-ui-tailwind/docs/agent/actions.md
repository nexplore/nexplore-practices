# Actions and tool views

## One registration per feature

Use `PuiActionRegistry.register(action)` in the feature that owns the action. Pass the returned cleanup to `DestroyRef.onDestroy`. Use stable IDs and label keys for titles, descriptions and groups. In a component, read `registry.forSurface('toolbar')` or `registry.forSurface('menu')` to render your own controls. A button can use `puiAction="inventory_list"` to follow visibility and invoke the same registered action.

```ts
const remove = inject(PuiActionRegistry).register({
    id: 'open-inventory',
    title: 'Inventory.Open',
    shortcut: 'g i',
    when: () => canReadInventory(),
    annotations: { readOnlyHint: true },
    run: () => openInventory(),
});
inject(DestroyRef).onDestroy(remove);
```

`pui-command-palette` and `pui-shortcut-help-dialog` use this registry. Chords such as `g i` ignore editable fields. Use `mod+k` for the platform command key. `when` can read route or permission signals. Hiding an action removes it from search and shortcuts and ends its WebMCP registration. Enforce permissions again at the data boundary.

Ordinary actions stay on human surfaces unless explicitly exposed. A tool definition is portable and can restrict its `surfaces` further. Use `execute` for a promise and `trigger` for UI events. A missing or contradictory read-only hint requires a decision. Register `pui-action-confirm` once in the shell or render your own view over the pending request from `PuiActionConfirm`. Call `decide` from a human interaction. Requests queue and support cancellation.

## Portable tools and Signal Forms

Start with a named export, an input schema and a `read` function. TypeScript infers the argument from the schema and the result from the function. This example uses Zod 4.2 or later. The main library has no schema runtime dependency.

```ts
import { defineAppTool } from '@nexplore/practices-ui-tailwind/agent';
import { z } from 'zod';

export const findProduct = defineAppTool({
    name: 'product_find',
    description: 'Find products by name.',
    input: z.strictObject({ query: z.string().max(40).default('') }),
    read: ({ query }) => ({ matches: ['Ink', 'Pen'].filter((name) => name.includes(query)) }),
});
```

Use a plain function or return a promise. The library checks cancellation before each handler starts and exposes an asynchronous `run` to the registry and server. For longer work, accept the second argument and pass its `signal` on to the operation. `read` declares read-only access explicitly. The library and generator derive the approval hints from the handlers. Optional metadata such as `annotations: { openWorldHint: false }` describes a tool confined to local data.

The input implements Standard Schema v1 and the Standard JSON Schema input converter. `toolInputSchema` describes it and `validateToolValue` validates unknown data. In the browser, pass the same schema to Signal Forms and register it with `appToolAction`.

```ts
const fields = form(signal({ query: '' }), (path) => validateStandardSchema(path, findProduct.input));
const action = appToolAction(findProduct, () => fields().value());
inject(DestroyRef).onDestroy(inject(PuiActionRegistry).register(action));
```

Forms, the registry and the server share the input schema. Keep service injection, browser APIs and eager component imports out of the tool module. The sample [generator](../../../samples-tailwind/mcp/generate.mjs) reads literal metadata, the lazy import and a closed set of Zod builders without executing feature code.

## Typed views

To show the result in an app view, share the input and output schemas with the component. The [working example](../../agent/src/stories/product.tool.ts) uses the same shorthand. TypeScript checks the relative import, named export, handler result and component's `tool` property together.

```ts
export const input = z.strictObject({ query: z.string().max(40).default('') });
export const output = z.strictObject({ matches: z.array(z.string()) });

export const findProduct = defineAppTool({
    name: 'product_find',
    description: 'Find products by name.',
    input,
    output,
    read: ({ query }) => ({ matches: ['Ink', 'Pen'].filter((name) => name.includes(query)) }),
    view: () => import('./product-view').then((m) => m.ProductView),
});
```

In `product-view.ts`, bind the same schemas to the incoming host messages. The component can read the pair only after both values have passed validation.

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectPuiToolView } from '@nexplore/practices-ui-tailwind/mcp-app';
import { input, output } from './product.tool';

@Component({
    selector: 'app-product-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @if (tool.value(); as data) {
            <output>{{ data.input.query }} — {{ data.result.matches.join(', ') }}</output>
        } @else if (tool.invalid()) {
            <p role="alert">The search result is invalid.</p>
        }
    `,
})
export class ProductView {
    readonly tool = injectPuiToolView(input, output);
}
```

For a proposal, use `injectPuiToolView(input, isPuiChangeSet)` to validate the versioned change set. A new request clears the previous pair and supersedes pending validation. The generated routes use the original loaders. The server build excludes their browser modules.

## WebMCP and provenance

`providePuiWebMcp({ enabled: false })` in `/agent/webmcp` is off by default. Pass an application-owned boolean signal to enable it at runtime. With no `document.modelContext` it does nothing. The provider registers each visible tool with an abort signal, contains registration errors and invalidates stale handles. Feedback uses the same registration helper and retains its own opt-in.

The registry validates input before recording activity. `PuiAgentActivity` keeps a bounded log of identifiers, titles, origins and status. Add `pui-agent-activity` for the default history. Store the origin with changed data and apply `[puiAgentOrigin]="record.origin"` on its view. The directive sets `data-origin` and gives agent changes a visible label. The log never needs a copy of the payload.

## Review and apply

For a change, supply `propose`, a review `view` and a separate `commit`. A proposal always uses the versioned change-set schema. Only `commit(input, ids, context)` applies the rows the human selected. The [publication example](../../../samples-tailwind/src/app/agent/inventory.tool.ts) demonstrates both steps.

```ts
export const publish = defineAppTool({
    name: 'publish',
    description: 'Review products for publication.',
    input,
    propose: previewPublication,
    view: () => import('./publication-view').then((m) => m.PublicationView),
    commit: publishSelected,
});
```

Return a `PuiChangeSetDto` from `propose`, including for one change. Version 1 contains a summary and rows with unique IDs, a name, an operation and `PuiDiff` changes. Validate with `isPuiChangeSet` or use `PUI_CHANGE_SET_SCHEMA`. Treat values and error messages as display data.

`PuiBatchReview` owns a `PuiDraftBatch` and an abortable apply callback. `pui-batch-review` composes the existing change set, change item and diff parts. Open a row for details. Removals start unselected. **Select all** explicitly includes every row, including removals. **Clear all** disables approval until you select a row. The primary button shows **Approve selection** or **Approve all** to match the current selection. Use `slot="context"` for a short note beside the summary and `--pui-batch-max-height` to fit the review to its container. Only the rows scroll. Each requested ID needs a unique acknowledgement. A missing or ambiguous acknowledgement is a failure. Failed rows move to the top and open their diffs. Retry submits just that row. Cancel aborts in-flight work. An application can use the diff renderer on its own, or edit drafts with ordinary forms, without registering a tool.

For WebMCP the registry waits for the review to finish. For MCP the model sees a proposal and the app calls the generated `<name>.commit` tool only on a human click. App-only visibility keeps it out of the model tool list. It does not grant authority. The server must authenticate the host, authorize each request, re-read the permitted records and validate the selected IDs. A production server should bind approvals to the exact proposed versions and make retries idempotent.

## Build a separate view

```sh
ng g @nexplore/practices-ui-tailwind:mcp-app --project my-app --base-href http://localhost:3001/mcp-assets/
ng run my-app:mcp-app
```

The schematic adds an isolated entry point, configuration, routes, styles, build target and optional peer declarations. Install the dependencies with your package manager. Rerunning preserves edited view files. Replace the initial route with your tool views. The [example](../../../samples-tailwind/mcp/app) shares providers and route loaders with the guide while bootstrapping its own root.

Use `provideMcpAppBridge({ name, version, webMcpBridge: false })` in the view. `PuiMcpAppBridge` exposes connection, input, result, host context, locale, theme, display mode and error signals. `[formField]="fields.query" puiToolPrefill="query"` fills a pristine scalar control and marks it with `data-origin="agent"`. A user edit takes priority. The host supplies surface, text, radius and typography values through `PUI_MCP_THEME_TOKENS`. Missing values use the light or dark library defaults. The library controls the primary accent.

The host owns authentication. Send data requests with `bridge.callTool` to app-only tools. Keep credentials and login UI outside the view. A separate token exchange would require explicit audience, expiry and renewal policies and is outside this implementation. See [packaging and sandbox origins](./mcp-app-packaging.md).

## Generate a coding registry

Run the following in the Angular workspace after changing tool definitions or components.

```sh
npm run gen:agent
npm run gen:agent -- --check
npm run gen:registry
npm run gen:registry -- --check
```

Commit the generated browser list, server registrations, routes and agent manifest alongside the definitions. The registry generator reads the same component manifest as the source-copy schematic and extracts selectors, bindings, host classes, slots, variants, theme tokens and story templates. It includes optional entry points and the tool manifest. Generated distribution files live under `dist/agent-registry`. Check mode only reads files and reports missing, modified and obsolete items.

The [local command](../../../samples-tailwind/README.md) serves `/registry.json`, `/r/<name>.json`, `/components.json`, `/agent-manifest.json`, `/change-set.schema.json`, `/llms.txt` and `/llms-full.txt`. Inspect a registry item before adding it to a project. The copy targets are root-relative under `~/src/app/pui/`. Use the library theme and shared styles once in the consuming application.
