# Tailwind schematics

Run the Angular CLI from the application workspace. For a workspace with several apps, pass `--project <name>` to each command.

## Set up the app

```sh
ng add @nexplore/practices-ui-tailwind
ng g @nexplore/practices-ui-tailwind:add-component --names button,breadcrumb
```

`ng add` configures Tailwind CSS 4 and PostCSS, copies the theme and shared styles, and registers `providePracticesTailwind()` and the chosen icons. It leaves the app's router title strategy in place. Labels work without a translation service.

- The default is Classic. Choose a variant with `--theme theme-nexplore.css` or `--theme theme-ktbe.css`. Each variant imports `theme.css`.
- Choose `--icon-pack lucide` (default), `ktbe` or `none`. Use `--skip-provider` to configure providers yourself.
- Set `--dest src/app/ui` on the first run to change the default destination, `src/practices-ui-tailwind`. Later runs reuse the recorded destination.
- Add `--shell sidebar` or `--shell topnav` to generate a shell. To add one later, run `ng g @nexplore/practices-ui-tailwind:add-shell --shell sidebar`. Import `AppShell` from `./app-shell` into the root component and place `<app-shell />` where the router outlet belongs. The generated shell contains its own outlet. A customized shell is never overwritten.

## Copy components

`add-component` follows imports, directory re-exports, templates and stylesheets in the packaged snapshot. The CLI imports each copied stylesheet in the global CSS file. When you copy a shell part, its local CSS takes the place of the corresponding packaged styles.

`ng add` imports `@nexplore/practices-ui-tailwind/sources.css` to scan the installed Angular templates and registers the copied source directory relative to the global stylesheet. For a standard `src/styles.css`, keep `@source './practices-ui-tailwind';` below the imports.

Import the copied standalone declarations from their local files. For the default destination, a component in `src/app` can use the button like this.

```ts
import { PuiButtonDirective } from '../practices-ui-tailwind/lib/button/button.directive';
import { PuiLabelPipe } from '@nexplore/practices-ui-tailwind';
```

```html
<button type="button" puiButton>{{ 'Practices.Labels_Save' | puiLabel }}</button>
```

Use comma-separated manifest names with `--names`, or `--all` for the full catalog. Use `--names change-review` for diff previews, `--names workspace-shell` for split panes and `--names feedback` for the feedback UI. For a copied feedback host, register `provideFeedback({ enabled: true, host: 'custom', sinks: [...] })` from the package. Controllers and configuration tokens stay shared.

Use the package entry points for integrations. The header and footer come from `@nexplore/practices-ui-tailwind/portal`. The `/status`, `/translate`, `/feedback-logging` and `/feedback-screenshot` entries also have their own imports. The packaged list of copyable files is in `schematics/add-component/files/component-manifest.json`.

## Update copies

```sh
ng g @nexplore/practices-ui-tailwind:update-components
ng g @nexplore/practices-ui-tailwind:update-components --names button,breadcrumb
```

Commit the project's `.practices-ui/*.hashdb.json` with the copied sources. It records the destination, generated file hashes and run history. The update command uses it to find installed components and shared styles. Running `add-component` again skips existing files and keeps the original baseline.

The default `--apply auto` updates unmodified files and prints a diff for local edits. Review those edits before choosing `--apply conflicts` to replace conflicting files or `--apply all` to replace all changed files in the selection. Both options can discard local changes.
