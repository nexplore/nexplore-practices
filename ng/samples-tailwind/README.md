# Tailwind component guide

Run the guide from the Angular workspace with the Node version in [`.nvmrc`](../.nvmrc).

```sh
npm ci
npm run start-tw
```

Open the local URL printed by the development server. Search the component directory by name or readiness. In **Appearance**, change the layout, theme and color mode independently. The [component inventory](src/app/guide/component-index.ts) connects the directory to its examples.

## Try the examples

- On `/form-with-hide-invalid`, submit an empty form, then correct a field to see its validation message clear.
- On `/tables`, filter the rows and check the page count. Compare the native table with `/grid-table`.
- On `/popups`, open a dialog and dismiss it with Escape. The [modal example](src/app/practices-ui-tailwind-samples/popups/modal.component.ts) shows how to project content.
- On `/portal-shell`, switch languages before returning to the directory. The [guide loader](src/app/translations.ts) shares English and German component labels with the library. French uses the English fallback.

The [shortcut editor](src/app/guide/bulk-review-demo.ts) shows how to review and apply several changes together. The [packaging example](../practices-ui-tailwind/docs/agent/mcp-app-packaging.md) has its own build targets.

## Use the library in an app

The guide builds against workspace source. For a separate Angular app, follow the [installation instructions](../practices-ui-tailwind/README.md#installation) and the [schematics guide](../practices-ui-tailwind/schematics/README.md). The CLI copies selected components and keeps local edits when updating them.
