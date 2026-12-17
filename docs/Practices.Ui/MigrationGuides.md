# Migration Guides

This file serves as an additional guide to the [changelog](../../CHANGELOG.md), explaining concepts and migration notes.

Note: The goal would be, with time, to synthesize these guides in their own documentation-files.

## Upgrading to 14.0.0

Version 14.0.0 builds `practices-ui-ktbe` with Tailwind CSS 4. The components look and behave the same, but Tailwind 4 changes how it is set up in a consuming application. Follow the steps below after updating the practices packages. The official [Tailwind CSS upgrade guide](https://tailwindcss.com/docs/upgrade-guide) explains the details.

-   [Before you start: create a visual baseline](#before-you-start-create-a-visual-baseline)
-   [Tailwind CSS 4 is required](#tailwind-css-4-is-required)
-   [Install Tailwind through PostCSS](#install-tailwind-through-postcss)
-   [Replace your `tailwind.config.js` with the shipped entry stylesheet](#replace-your-tailwindconfigjs-with-the-shipped-entry-stylesheet)
-   [`@apply` and `theme()` in component styles need `@reference`](#apply-and-theme-in-component-styles-need-reference)
-   [Renamed and removed utilities](#renamed-and-removed-utilities)
-   [Behaviour changes](#behaviour-changes)
-   [Prettier](#prettier)
-   [Action dialog: the actions are no longer converted in place](#action-dialog-the-actions-are-no-longer-converted-in-place)
-   [Table column: `columnLabelKey` instead of `translate`](#table-column-columnlabelkey-instead-of-translate)
-   [Removed deprecated APIs](#removed-deprecated-apis)

### Before you start: create a visual baseline

Tailwind 4 changes defaults, the cascade and the generated CSS in subtle ways (see [Behaviour changes](#behaviour-changes)). Most of the differences are not visible in a code review and are easily overlooked when clicking through an application. While migrating the library, screenshot comparisons found, for example, doubled spacing in a menu, a calendar with higher rows on small screens and a grey instead of a black focus border.

We therefore recommend to take screenshots of your application with [Playwright](https://playwright.dev) **before** updating, and to compare against them afterwards:

1. On your current version (before the update), install Playwright:

    ```bash
    npm install --save-dev @playwright/test
    npx playwright install chromium
    ```

2. Write a test that opens the important pages and states (open dialogs, dropdowns, forms with validation errors, small and large viewports) and takes a screenshot of each:

    ```ts
    import { expect, test } from '@playwright/test';

    const pages = ['/', '/orders', '/orders/42', '/settings'];

    for (const path of pages) {
        test(`page ${path}`, async ({ page }) => {
            // Fixed time with offset, so dates and calendars render the same in every run and on every machine
            // (set `locale` and `timezoneId` of the browser in playwright.config.ts as well)
            await page.clock.setFixedTime(new Date('2025-03-14T10:00:00+01:00'));
            await page.goto(path);
            await expect(page).toHaveScreenshot({ fullPage: true, animations: 'disabled' });
        });
    }
    ```

    The relative paths need a `baseURL` in `playwright.config.ts`, e.g. `use: { baseURL: 'http://localhost:4200' }`, and a running application (or a [`webServer`](https://playwright.dev/docs/test-webserver) entry that starts it).

3. Create the baseline with `npx playwright test --update-snapshots` and commit the screenshots (with [Git LFS](https://git-lfs.com) to keep the repository small).
4. Migrate as described below, then run `npx playwright test`. `npx playwright show-report` shows the expected, actual and diff image of every changed screen. Fix unintended changes, then update the screenshots and commit them, so the review shows exactly what changed.

Screenshots depend on the fonts and the rendering of the operating system. Create and compare them on the same platform, ideally in the official Playwright Docker image (`mcr.microsoft.com/playwright`), so they also match on the build server. The visual regression tests of the library ([`ng/visual-tests`](../../ng/visual-tests/README.md)) show a complete setup, including deterministic timers and interaction states.

### Tailwind CSS 4 is required

`@nexplore/practices-ui-ktbe` now declares `tailwindcss >=4.1.0 <5.0.0` as peer dependency. Tailwind CSS 3 is no longer supported. Tailwind 4.0.x is not supported either: it ignores the `content` paths of the KTBE preset, so the classes used by the library components would not be generated.

```jsonc
// Before (13.x)
"tailwindcss": ">=3.2.4 <5.0.0"

// After (14.0.0)
"tailwindcss": ">=4.1.0 <5.0.0"
```

### Install Tailwind through PostCSS

Tailwind 4 is no longer a PostCSS plugin itself, Angular loads it through `@tailwindcss/postcss`. The Angular CLI (and ng-packagr) pick up a PostCSS configuration file in the project or workspace root.

```bash
npm install --save-dev tailwindcss@4 @tailwindcss/postcss
```

If you want to use the official upgrade tool for your templates, run it before this step, see [Renamed and removed utilities](#renamed-and-removed-utilities).

Create a `.postcssrc.json` next to your `angular.json` (or in the project root):

```json
{
    "plugins": {
        "@tailwindcss/postcss": {}
    }
}
```

`autoprefixer` and `postcss-import` are handled by Tailwind 4 and can be removed from an existing PostCSS configuration.

### Replace your `tailwind.config.js` with the shipped entry stylesheet

Tailwind 4 is configured in CSS. The library now ships `tailwind.css`, which loads Tailwind, the KTBE preset (`tailwind.config.js`, still shipped) and registers the sources of the library. Replace the `@tailwind` directives in your global stylesheet with a single import and delete the `tailwind.config.js` that was copied from `samples-ktbe`.

```css
/* Before (13.x) - styles.css, together with a tailwind.config.js that used the KTBE preset */
@tailwind base;
@tailwind components;
@tailwind utilities;

/* After (14.0.0) - styles.css, no tailwind.config.js needed */
@import '@nexplore/practices-ui-ktbe/tailwind.css';
```

Tailwind 4 detects the sources of your application automatically (it ignores `node_modules` and everything in `.gitignore`). The sources of the library are registered by the preset, so the `content` entry for `@nexplore/practices-ui-ktbe` is not needed anymore.

If your application has its own Tailwind customizations (theme values, plugins), keep a `tailwind.config.js` that uses the KTBE preset and load it with `@config` instead of importing the shipped stylesheet. Copy the imports from `node_modules/@nexplore/practices-ui-ktbe/tailwind.css` so that the utilities stay un-layered (see [Behaviour changes](#behaviour-changes)), and the `@theme` block, which removes the `2xl` breakpoint that Tailwind 4 keeps from its default theme:

```css
@layer theme, base, components, utilities;
@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/preflight.css' layer(base);
@import 'tailwindcss/utilities.css';
@config '../tailwind.config.js';

@theme {
    --breakpoint-2xl: initial;
}
```

```js
// tailwind.config.js
module.exports = {
    presets: [require('@nexplore/practices-ui-ktbe/tailwind.config.js')],
    theme: {
        extend: {
            // your customizations
        },
    },
};
```

The plugin files of the library are CommonJS files with the `.cjs` extension now (`tailwind-tooltip-arrow.plugin.js` is renamed to `tailwind-tooltip-arrow.plugin.cjs`). The preset already loads them; if you load a plugin yourself, use `require('@nexplore/practices-ui-ktbe/tailwind-tooltip-arrow.plugin.cjs')`. `tailwind.config.js` and `tailwind-tooltip-arrow.plugin.js` are still shipped for applications that load them by file path, but they are ES modules now: `require()` of these files needs Node 20.19 or later, `@config` and `import` work everywhere. With `require()`, use the package path (`@nexplore/practices-ui-ktbe/tailwind.config.js` resolves to the `.cjs` file) or the `.cjs` files.

### `@apply` and `theme()` in component styles need `@reference`

Tailwind 4 compiles every stylesheet on its own, including the inline `styles` and `styleUrls` of Angular components. A component stylesheet that uses `@apply` or `theme()` has to reference the global stylesheet first, otherwise the build fails with `Cannot apply unknown utility class`. The path is relative to the component file.

```ts
@Component({
    styles: `
        @reference '../../styles.css';

        my-component {
            @apply flex flex-col gap-2;
        }
    `,
})
```

`@reference` only loads the theme, it does not duplicate any CSS in the component styles.

### Renamed and removed utilities

Tailwind 4 renamed some utilities and removed others. The library's templates were migrated, the following utilities have to be replaced in your application.

The official upgrade tool `npx @tailwindcss/upgrade` replaces most of them, but only while Tailwind 3 is still installed: after `tailwindcss@4` is installed, it makes no changes. To use it, run it first on a clean branch, before [installing Tailwind 4](#install-tailwind-through-postcss). Keep its changes to your templates and discard its changes to the stylesheets and the `tailwind.config.js`: it imports `tailwindcss` with layered utilities, which this guide avoids (see [Behaviour changes](#behaviour-changes)). Then follow this guide. The tool does not replace the `*-opacity-*` utilities, replace them by hand.



| Tailwind 3                                           | Tailwind 4                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `outline-none`                                       | `outline-hidden` (`outline-none` now really removes the outline)   |
| `rounded`, `rounded-sm`                              | `rounded-sm`, `rounded-xs`                                         |
| `shadow`, `shadow-sm`, `shadow-inner`                | `shadow-sm`, `shadow-xs`, `inset-shadow-sm`                        |
| `blur`, `blur-sm`, `backdrop-blur-sm`                | `blur-sm`, `blur-xs`, `backdrop-blur-xs`                           |
| `ring`                                               | `ring-3`                                                           |
| `flex-grow`, `flex-shrink`                           | `grow`, `shrink`                                                   |
| `overflow-ellipsis`                                  | `text-ellipsis`                                                    |
| `bg-opacity-*`, `text-opacity-*`, `border-opacity-*` | opacity modifier on the color, e.g. `bg-black/10`, `text-black/60` |
| `!flex` (important prefix)                           | `flex!` (important suffix)                                         |
| `bg-[--my-var]`                                      | `bg-(--my-var)`                                                    |

### Behaviour changes

-   **Cascade layers:** By default Tailwind 4 puts its utilities into the `utilities` cascade layer, where they lose against every un-layered rule, including Angular component styles. The shipped `tailwind.css` deliberately imports the utilities without a layer, so utility classes on a component's host element keep overriding the component's own styles like in Tailwind 3. If you build your own entry stylesheet, import `tailwindcss/utilities.css` without `layer(utilities)` to keep this behaviour.
-   **Base styles no longer win against utilities:** The base styles of the KTBE preset are in the `base` layer, so every utility overrides them, regardless of the selector specificity. In Tailwind 3 some base rules won because of their higher specificity:
    -   `a:hover` turned links red even with a text color utility (e.g. `<a class="text-black">`). Add `hover:text-red` where links should still turn red.
    -   `ul.list-none` and its `li` elements had no margin, even with a margin utility (e.g. `<ul class="list-none mt-4">`). These utilities are applied now, remove them if the margin is not wanted.
-   **Base styles lose against un-layered CSS:** CSS without a cascade layer (e.g. Bootstrap or your own global stylesheet) always wins against the `base` layer, even with a lower specificity. For example, `ul { margin-bottom: 10px }` now wins against `ul.list-none { margin: 0 }` of the preset, and `h1 { ... }` against its heading styles. If your application loads such CSS, import it into a layer before `base` (e.g. `@layer bootstrap, theme, base, components, utilities;` and `@import 'bootstrap/dist/css/bootstrap.css' layer(bootstrap);`), or set the affected values with utilities (e.g. `<ul class="m-0 list-none">`). The lists in the header, footer and navigation of the library set `m-0` themselves.
-   **`.h1` to `.h6` are generated with the utilities:** In Tailwind 3 they were part of `@tailwind components`. Utilities on the same element still override them (e.g. `<h1 class="h4 mb-0">`), but they can now win against your own CSS: they come at the position of the utilities, after rules that used to follow `@tailwind components`, and they always win against rules in `@layer components`, which is a real cascade layer now. If other CSS defines these classes in your application (e.g. Bootstrap), exclude them in your global stylesheet with `@source not inline('{h1,h2,h3,h4,h5,h6}');`. The title of the action dialog uses `.h4` and then gets its style from that CSS too.
-   **`hidden` no longer wins against every display utility:** Tailwind 4 sorts the display utilities alphabetically, so on the same element `hidden` loses against `inline`, `inline-*`, `list-item` and `table-*` (also with the same variant, e.g. `md:hidden md:table-cell`). In Tailwind 3 `hidden` came last. A variant still wins against a plain utility (`max-md:hidden` hides a `table-cell`). Check your own elements that combine such classes, or use `hidden!`.
    -   The library components no longer set their display with a host class: `puibe-table`, `puibe-table-row`, `puibe-table-column`, `puibe-table-cell`, `puibe-table-footer`, `puibe-checkbox-group` and `puibe-icon-enumeration` set it in their component styles (`@layer components`), so `hidden` or `[class.hidden]` on them work as before. `puibe-tooltip-button` no longer has the class `inline` (custom elements are inline anyway).
    -   The attribute directives `puibeButton`, `puibeCalendarToolbarItem`, `puibeHeaderMainMenuItem`, `puibeHeaderServiceMenuItem`, `puibeHeaderLanguageMenuItem`, `puibeFooterMenuItem` and `puibeTableCell` no longer add `inline-flex`, `inline-block` or `table-cell`. They add a marker class instead (`puibe-button`, `puibe-calendar-toolbar-item`, `puibe-header-main-menu-item`, `puibe-header-service-menu-item`, `puibe-header-language-menu-item`, `puibe-footer-menu-item`, `puibe-table-cell`), and the KTBE preset sets the display of these classes as a base rule. So `hidden` and `hidden md:inline-flex` on them work as before, also when a directive is used as a host directive (`hostDirectives`). A display utility of your own on these elements now applies too (e.g. `<a puibeButton class="flex">`; before, `inline-flex` won).
-   **`leading-*` wins against the line height of `text-*`:** A font size utility sets its line height only as a fallback, so `leading-*` on the same element always wins, also against a font size with a variant: `leading-tight max-sm:text-h6` keeps `leading-tight` below `sm`. In Tailwind 3 the later `text-*` set its own line height. Every font size of KTBE (`text-h1` to `text-h6`, `text-small`, ...) has its own line height; remove `leading-*` where the line height of the font size should apply, or set it with the same variant as the font size.
-   **Buttons:** Tailwind 4 no longer sets `cursor: pointer` on buttons. The KTBE preset restores it for enabled buttons.
-   **Form controls are transparent:** Tailwind 4 resets the background of native `input`, `select` and `textarea` elements; in Tailwind 3 they kept the white background of the browser. Add `bg-white` to your own controls on a colored background. `puibeInput` and the controls of the table pagination set it themselves.
-   **Placeholders:** Placeholder text uses the current text color at 50% opacity instead of a fixed gray.
-   **Stacked variants** apply from left to right instead of right to left (e.g. `first:*:pt-0` becomes `*:first:pt-0`).
-   **Default ring:** `ring` is 1px wide and uses `currentColor` (3px blue in Tailwind 3). The library does not use it.
-   **Hover** styles only apply on devices that support hover.
-   **Kept from Tailwind 3 by the KTBE preset**, so that applications look the same after the update:
    -   `scale-*`, `scale-x-*` and `scale-y-*` scale with `transform` (Tailwind 4 uses the `scale` property, which renders the text of focused and hovered buttons bolder). Negative values (`-scale-*`) use the Tailwind 4 implementation; don't combine them with a positive scale utility on the same element. `scale-none` also resets this scale (e.g. `hover:scale-105 disabled:scale-none`). Tailwind 4 emits `skew-*` and `rotate-x-*`/`rotate-y-*`/`rotate-z-*` after the scale utilities, so without a variant on the same element (`skew-x-6 scale-105`) the scale is lost; `skew-x-6 hover:scale-105` works.
    -   The fallbacks of the `sans` font family after Roboto are the ones of Tailwind 3 (Tailwind 4.3 changed its default stack, so glyphs missing in Roboto, e.g. arrows, came from another font).
    -   `scrollbar-thin` shows the KTBE scrollbar in Chrome and Edge. Tailwind 4 has its own `scrollbar-thin` utility (`scrollbar-width: thin`), which disables the `::-webkit-scrollbar` styles; the preset resets it. The KTBE scrollbar styles and the arrows of the `arrowtip-*` utilities only apply to the plain class, not with a variant (e.g. `md:scrollbar-thin`): they are flat base rules, so that critical CSS inlining of production builds can read them.
    -   Only the breakpoints of the preset (`xs` to `xl`) exist. Tailwind 4 keeps the `2xl` breakpoint of its default theme, the shipped `tailwind.css` removes it, so `2xl:` classes still do nothing.

### Prettier

`prettier-plugin-tailwindcss` supports Tailwind 4 with the `tailwindStylesheet` option from version 0.6.9, which requires Prettier 3. Replace the `tailwindConfig` option by `tailwindStylesheet` pointing to your global stylesheet and list the plugin explicitly, because Prettier 3 does not load plugins automatically.

```json
{
    "plugins": ["prettier-plugin-tailwindcss"],
    "tailwindStylesheet": "./src/styles.css"
}
```

### Action dialog: the actions are no longer converted in place

`PuibeActionDialogService` no longer replaces the `command` of the action objects you pass in (e.g. a shared constant) with the created `Command`. It works on copies, so `action.command` stays the function or command you passed in. Read the commands from the dialog component if you need their state (e.g. `busy$`).

`PUIBE_DIALOG_PRESETS.confirmDelete` can now be called outside of an injection context (e.g. in a click handler). It no longer converts the delete action into a `Command`: `config.actions.DELETE` is the function or command you passed in, and the `action-delete` status category is in the new `actionCommandOptions` of the configuration. The dialog creates the command when it opens. Nothing changes if you pass the preset to `PuibeActionDialogService`, also when you copy its `actions` or change its `actionTemplates`. As before, a `DELETE` action that you put in place of the one of the preset runs without the `action-delete` status category. If your code reads `config.actions.DELETE` as a `Command` (e.g. `busy$` or `trigger`), create the command yourself with `command.fromInput(...)`.

### Table column: `columnLabelKey` instead of `translate`

`puibe-table-column` has the new inputs `columnLabelKey` and `columnLabelKeyParams`. Use them to translate a column label instead of the `translate` attribute, which collides with the `translate` directive of ngx-translate: `translate` without a key (`<puibe-table-column translate>Labels.Name</puibe-table-column>`) is deprecated in ngx-translate 18 and removed in 19, and with ngx-translate 18 `translate="Labels.Name"` replaces the whole content of the column, including the sort button. `PuibeTableColumnTranslateDirective` is deprecated.

```html
<!-- before -->
<puibe-table-column translate>Labels.Name</puibe-table-column>
<puibe-table-column translate="Labels.Count" [translateParams]="{ max: 10 }"></puibe-table-column>

<!-- after -->
<puibe-table-column columnLabelKey="Labels.Name" />
<puibe-table-column columnLabelKey="Labels.Count" [columnLabelKeyParams]="{ max: 10 }" />
```

### Removed deprecated APIs

-   `PuibeReadonyLabelValueComponent` (typo): use `PuibeReadonlyLabelValueComponent`, selector and inputs are the same.
-   `PuibeTablePageSizeComponent.getLabel()`: the select references the projected label with `aria-labelledby`. Read the text of the projected content yourself if you need it.

## Upgrading to 13.0.0

Version 13.0.0 builds the Angular packages with Angular 22. It contains no intended behaviour changes, but the following breaking changes affect consuming applications.

-   [Angular 22 is required](#angular-22-is-required)
-   [Updated peer dependencies](#updated-peer-dependencies)
-   [Deep imports no longer resolve](#deep-imports-no-longer-resolve)
-   [Declare `practices-ng-common-util` when you import it](#declare-practices-ng-common-util-when-you-import-it)
-   [`DialogService` constructor (`practices-ui-clarity`)](#dialogservice-constructor-practices-ui-clarity)
-   [ng-select copies its classes to the dropdown panel](#ng-select-copies-its-classes-to-the-dropdown-panel)

### Angular 22 is required

13.0.0 declares `>=22.0.0 <23.0.0` as the Angular peer range of all `@nexplore/practices-*` Angular packages and drops Angular 18 to 21. Upgrade your application to Angular 22 first (see the [Angular update guide](https://angular.dev/update-guide)), then update the practices packages. Later releases accept Angular 21.2 again, see the note below.

```jsonc
// Before (12.x)
"@angular/core": ">=18.0.0 <22.0.0"

// After (13.0.0)
"@angular/core": ">=22.0.0 <23.0.0"

// After (releases after 13.0.0)
"@angular/core": ">=21.2.0 <23.0.0"
```

> [!NOTE]
> The releases after 13.0.0 accept Angular `>=21.2.0 <23.0.0` again (and `@ng-select/ng-select` `>=21.0.0 <22.0.0 || >=24.0.0 <25.0.0` for `practices-ui-ktbe`). Applications on Angular 21.2 can update without upgrading Angular first. The packages are still built with Angular 22; the CI checks the Angular 21 lower bound with [`ng/compat/angular-21`](../../ng/compat/angular-21/README.md), with ng-select 21.0.0 and 21.8.2. ng-select 23 is not supported.
>
> With ng-select 21, two behaviours of ng-select itself differ from ng-select 24:
>
> -   A select with a remote-search select view source (`searchable: true` without `localSearch`) loads its items once more, without filter, after an item is selected, the dropdown is closed or the value is cleared. ng-select 21 emits `null` to the typeahead in these cases, ng-select 24 only emits while typing.
> -   ng-select 21 always prevents the default of Escape, also when the dropdown is closed. A surrounding dialog therefore does not close on Escape while the select has the focus.

### Updated peer dependencies

The following third-party peer dependencies changed with Angular 22:

| Package                | Used by                             | 12.x               | 13.0.0             | After 13.0.0                             |
| ---------------------- | ----------------------------------- | ------------------ | ------------------ | ---------------------------------------- |
| `@ng-select/ng-select` | `practices-ui-ktbe`                 | `>=13.0.0 <22.0.0` | `>=24.0.0 <25.0.0` | `>=21.0.0 <22.0.0 \|\| >=24.0.0 <25.0.0` |
| `@clr/angular`         | `practices-ui-clarity`              | `>=15.0.0 <19.0.0` | `>=18.4.0 <19.0.0` | unchanged                                |
| `@ngx-translate/core`  | `practices-ui`, `practices-ui-ktbe` | `>=15.0.0 <18.0.0` | `>=17.0.0 <18.0.0` | unchanged                                |
| `@ngx-translate/core`  | `practices-ui-clarity`              | `>=15.0.0 <17.0.0` | `>=17.0.0 <18.0.0` | unchanged                                |

If your application uses one of these packages directly, update it together with the practices.

### Deep imports no longer resolve

The packages are now built with ng-packagr 22, which bundles each library's types into a single file and only exposes the entry point through the `exports` map. Imports from `@nexplore/practices-*/lib/...` fail with "Cannot find module". Import from the package root instead.

```ts
// Before
import { TableViewSourceWithSignals } from '@nexplore/practices-ng-list-view-source/lib/table-view-source-fluent-builder/types';

// After
import { TableViewSourceWithSignals } from '@nexplore/practices-ng-list-view-source';
```

`TableViewSourceWithSignals`, `SelectViewSourceWithSignals`, `TypedTableViewSourceConfig` and `TypedSelectViewSourceConfig` were added to the public API of `practices-ng-list-view-source` for this. If you deep-import something else that is not exported, please open an issue.

### Declare `practices-ng-common-util` when you import it

`@nexplore/practices-ng-common-util` is a peer dependency of most practices packages, so it is installed anyway. If your application imports from it directly, add it to your own `package.json` with the same version as the other practices packages.

```jsonc
"dependencies": {
    "@nexplore/practices-ng-common-util": "13.0.0",
    "@nexplore/practices-ng-forms": "13.0.0",
    // ...
}
```

### `DialogService` constructor (`practices-ui-clarity`)

`DialogService` no longer injects `ComponentFactoryResolver`, because `DomPortalOutlet` from `@angular/cdk` 22 no longer accepts it. This only affects you if you create `DialogService` with `new` or extend it; injecting it is unchanged.

```ts
// Before
new DialogService(componentFactoryResolver, appRef, injector, translateService, document);

// After
new DialogService(appRef, injector, translateService, document);
```

### ng-select copies its classes to the dropdown panel

Since ng-select 24, the dropdown panel is rendered in an overlay outside of the `ng-select` element, and ng-select copies the classes of the `ng-select` element (except Angular's form classes like `ng-invalid`) to the panel. Layout utilities that you put on the select, e.g. a width, margin or padding, therefore also apply to the panel. Put them on a wrapper element instead, and style the panel through `panelClass`:

```html
<!-- Before: the width and margin also apply to the dropdown panel -->
<ng-select puibeInput class="mt-4 w-64" ...></ng-select>

<!-- After -->
<div class="mt-4 w-64">
    <ng-select puibeInput ...></ng-select>
</div>
```

Styles for the panel that used a selector below the `ng-select` (e.g. `.my-select .ng-dropdown-panel`) no longer match either: use `panelClass="my-panel"` and `.ng-dropdown-panel.my-panel` instead.

## Migrating to use Signals

### Inputs and outputs

Inputs and outputs should be described using the new signal-based factory functions by default:

```ts
// Before:
@Input()
myValue?: string;

@Input({required: true})
myRequiredValue: number;

@Output()
myValueChange = new EventEmitter<string>()

@ViewChild('triggerButton', { static: true })
triggerButton: ElementRef;

// Now (signal-based approach):
readonly myValueSignal = input<string | null>(null, {alias: 'myValue'});
readonly myRequiredValueSignal = input.required<number>({alias: 'myValue'});
readonly myValueChange = output<string>() // If an observable is preferred, it's acceptable to still use `@Output()`.
protected readonly triggerButtonSignal = viewChild('triggerButton', {read: ElementRef});
```

### Constructor injection

It is now preferred to use `inject()` over constructor injection:

```ts
// Before
constructor(private readonly _api: MyApiProxy) {

}

// Now
private readonly _api = inject(MyApiProxy);
```

### Effects

Effects are the glue between signals and any other non-standard behaviors.
The Practices Library offers some helper functions to work with effects.

#### `withEffects`

Often, it's hard to keep signals and related effects together, and it's not nice to put all effects in the constructor, especially in bigger components.
That's where the `withEffects` utility comes into play:

```ts
class MyComponent {
    // Before
    protected readonly xyzSignal = signal(...)
    public constructor() {
        effect(() => {
            const xyz = this.xyzSignal();
            ...
        });
    }

    // Now
    protected readonly xyzSignal = withEffects(
        signal(...),
        effect(() => {
            const xyz = this.xyzSignal();
            ...
        })
    );
}
```

Note, it's not always possible to use `withEffects`, for example `input()` does not allow using it because of the way the Angular compiler works.

#### `subscriptionEffect`

Imagine a component that has an input, and every time the input changes, an Rx Observable needs to be subscribed to.

```ts
function createSomeLongLastingObservable$(value: string): Observable<...>
{
    return interval(1000)...
}

class MyComponent {
    // Before
    private _mySubscription = new Subscription();

    public readonly myInput = input<string>('');

    public constructor() {
        effect(() => {
            const myValue = this.myInput();
            this._mySubscription?.unsubscribe();
            this._mySubscription = createSomeLongLastingObservable$(myValue).subscribe(...);
        })
    }

    // Now
    public readonly myInput = input<string>('');

    public constructor() {
        subscriptionEffect(() => {
            const myValue = this.myInput();
            return createSomeLongLastingObservable$(myValue).subscribe(...);
        })
    }
}
```

## Reactive Forms

The practices library offers a new form group builder that makes working with signals much easier.

```typescript
class MyComponent {
    // Before
    constructor(private formBuilder: FormBuilder) {}
    myForm = this.formBuilder.formGroup({
        name: this.formBuilder.formControl<string | null>(null),
        ...
    });

    // Now
    protected readonly myForm = formGroup.withBuilder(({control}) => ({
            name: control<string | null>(null),
            email: control<string | null>(null),
            isEmailRequired: control<boolean>(false), email: control<string | null>(null),
            isEmailRequired: control<boolean>(false),
        })
        .withValidation(({dependent, conditional}) => ({
                name:  conditional(() => this.isNameRequiredSignal() && Validators.required), // Name is required whenever the given signal is true
                email: dependent(({isEmailRequired}) => isEmailRequired && [Validators.required]), // Validator is reapplied whenever `isEmailRequired` changes
                isEmailRequired: []
        }))
        .withEffect((myForm) => {
            const valid = myForm.validSignal();
            if (!valid) {
                console.log('form got invalid!');
            }
        });

    public readonly isNameRequiredSignal = input(false);
}
```

For more information, see [practices-ng-forms](../../ng/practices-ng-forms/README.md).

## ListViewSource

The ListViewSource class is still available, but a new fluent builder API has been introduced for `tableViewSource` and `selectViewSource`, which offers additional functionality, such as directly connecting a filter form group to the view source.

Example:

```typescript
import { tableViewSource } from '@nexplore/practices-ng-list-view-source';
...

@Component({
    ...,
    imports: [
        PracticesKtbeTableComponentsModule,
        PracticesKtbeFormComponentsModule,
        ...
    ],
    templateUrl: './sample-list-component.html',
})
export class SampleListComponent {
    private _sampleApi = inject(SampleApiProxy);

    protected readonly filterForm = formGroup.withBuilder(({control}) => ({
        keywords: control<string | null>(null),
    }));

    protected readonly sampleViewSource = tableViewSource
        .withFilterForm({
            type: SampleListEntryDto,
            filterForm: this.filterForm,
            loadFn: (params) =>
                this._sampleApi.getAll(
                    params.filter.keywords,
                    params.skip,
                    params.take,
                    params.orderings,
                    params.includeTotal,
                ),
            columns: {
                name: {
                    columnLabelKey: 'Labels.Sample_Name',
                    sortable: true,
                },
                createdBy: {
                    columnLabelKey: 'Labels.CreatedBy',
                    sortable: true,
                },
                ...
            },
            orderBy: 'name',
        })
        .withPersistedParams(persistParamsInCurrentNavigation());
}
```

For more information, see [practices-ng-list-view-source](../../ng/practices-ng-list-view-source/README.md).

## DestroyRef

Previously, the practices library offered the `DestroyService` class, which is now obsolete and replaced by Angular's built-in `DestroyRef`

```ts
// Before
@Component({
   ...
   providers: [DestroyService],
})
export class MyComponent {
   constructor(private readonly _destroy$: DestroyService) {
       someObservable.pipe(
           takeUntil(this._destroy$)
       ).subscribe(....)
   }
}

// Now
export class MyComponent {
   // Provider is no longer necessary
   constructor() {
       someObservable.pipe(takeUntilDestroyed()).subscribe(...);

       // Alternatively, practices provide this helper:
       subscriptionEffect(() => someObservable.subscribe(...))
   }
}
```

## Proposal Component styles

So far, we have mostly regulated component-specific styles using CSS classes directly on the component element:

```ts
@Component(
  selector: 'puibe-my-component',
  ...
)
export class PuibeMyComponent {
  @HostBinding('class')
  readonly className = 'm-6';
}
```

This works quite well, with a few drawbacks:

- These classes cannot be overridden from the outside if, for example, a different margin needs to be set, then the selector with the highest specificity will win, making the behavior quite unpredictable.
- The markup appears polluted, and it's not clear whether a class was set by the app or the library.

Recently, I found an approach that eliminates these drawbacks.

It's easiest to explain with an example:

```ts
@Component(
  selector: 'puibe-my-component',
  ...
  styles: [
      `
          puibe-my-component {
              @apply m-6;
          }
      `,
  ],
  encapsulation: ViewEncapsulation.None,
)
export class PuibeMyComponent {

}
```

Using the `@apply` directive allows applying Tailwind classes without using the `class` attribute.
Using `ViewEncapsulation.None` prevents the selector from becoming too specific and thus cannot be overridden.

However, there was still a problem with directives that always had higher specificity than Tailwind classes due to their attribute selectors.

To the rescue comes a relatively new CSS feature, the `:where()` pseudo-class.
This allows creating selectors with `0` specificity.
Since directives cannot have styles, these must be defined in a global stylesheet or in the stylesheet of a parent component.
In the following (relatively meaningless) example, you can see how this can be applied with Tailwind:

```ts
@Component(
  selector: 'my-list',
  ...
  styles: [
      `
          my-list:where([myListAddMargins]) {
              @apply m-6;
          }
      `,
  ],
  encapsulation: ViewEncapsulation.None,
)
export class ListComponent {

}

@Directive(
  selector: '[myListAddMargins]',
)
export class ListAddMarginsDirective {

}
```

Now the selector is on the tag name itself and can be overridden with Tailwind CSS classes as a consumer of the library without "unknown third parties".

The browser support for `:where()` is quite good: https://caniuse.com/?search=%3Awhere

## Commands

A command contains an action that can be asynchronous or synchronous, as well as the status of this action, e.g., whether it is running or an error has occurred.

```ts
sampleCommand = command.action((args: SampleArgs) => {
  return this.apiProxy.doSomethingAsync(args.id);
});
```

This command can be triggered via a directive in the UI, for example on click:

```html
<button puibeButton [clickCommand]="sampleCommand" [commandArgs]="{id: 123}">
  ...
</button>
```

### Migration from old Command Syntax

Commands were typically defined as a `Command` class:

```ts
// Before (deprecated)
myCommand = Command.create((args: SampleArgs) => {
    return this.apiProxy.doSomethingAsync(args.id);
}, {
  statusCategory: 'action'
  successMessage: 'Successfully did something',
  blocking: true
});

// New
myCommand = command.action((args: SampleArgs) => {
  return this.apiProxy.doSomethingAsync(args.id);
}, {
  status: {
    statusCategory: 'action',
    successMessage: 'Successfully did something',
    blocking: true
  }
});
```

## Status Hub

The new Status Hub reads all status updates from the StatusService and presents them to the user.
The component must be instantiated once globally in the application:

```html
<puibe-status-hub>
  <ng-container *puibeIfErrorStatus="let status">
    Something went wrong!
    <puibe-expansion-panel
      *ngIf="status.error?.stack ?? status.error?.message"
      caption="Details"
      class="grow-0 text-black"
      [enableContentScroll]="true"
    >
      <code *ngIf="status.error.stack" class="whitespace-pre">
        {{ status?.error.stack ?? status.error?.message }}</code
      >
    </puibe-expansion-panel>
  </ng-container>
</puibe-status-hub>
```

## Status Service Extensions

There are some extensions to the `StatusService` that allow for more precise definition of what the intention of a status operation is (and how it should be displayed by the StatusHub):

```ts

/**
 * Generic category to specify the intend of an operation.
 *
 * Used to guide the visual representation of a the status progress.
 */
export type StatusCategory = 'none' | 'action' | 'query' | 'query-list' | 'action-save' | 'action-delete';

export interface StatusProgressOptions {
    /** If `true`, the running operation should block the user from interacting */
    blocking?: boolean;

    /** Allows to inform the user with a custom message regarding the progress */
    progressMessage?: string | Observable<string>;

    /** Set a success message for when the status reports success */
    successMessage?: SuccessMessage;

    /** Set a custom error message for when the status reports an error */
    errorMessage?: ErrorMessage;

    /** If `true`, the progress will not be shown (eg. no busy spinner), unless an error occurs. */
    silent?: boolean;

    /**
     * Generic category to specify the intend of an operation.
     *
     * Used to guide the visual representation of a the status progress.
     */
    statusCategory?: StatusCategory;
}

....
registerAction(sourceObservable, {statusCategory: 'action-save'});
```

These commands also support the same options:

```html
<button
  puibeButton
  [clickCommand]="saveCommand"
  [commandOptions]="{ status: { statusCategory: 'action-save'} }"
>
  ...
</button>
```

Or directly when creating the command:

```ts
command.action(() => ..., { status: {statusCategory: 'action-save'} })
```

The result would be a toast message with the text `Saving...`, and after successful execution of the action, a success toast message would appear.

## Dirty Guard

The `PuiGlobalDirtyGuardDirective` prevents leaving an unsaved form and confronts the user with a confirm dialog.

The directive must be defined globally in the router outlet:

```html
<main class="mt-10 focus:outline-hidden" tabindex="-1">
  <h1 class="sr-only">{{ title$ | async }}</h1>
  <router-outlet puiGlobalDirtyGuard></router-outlet>
</main>
```

To mark a route with the dirty state, there are two approaches:

### Approach 1: `CanDeactivate` / `IHasDirtyFormState` (Legacy)

The component must implement either the `CanDeactivate` or the `IHasDirtyFormState` interface:

```ts
export class SamplePageComponent implements IHasDirtyFormState {
  // This formState is used by the PuibeGlobalDirtyGuardDirective
  readonly formState$ = new BehaviorSubject<IPuibeFormState>();
}
```

```html
<!-- sample-page.component.html -->
<form
  [formGroup]="sampleForm"
  puibeForm
  (formStateChange)="formState$.next($event)"
>
  ...
</form>
```

### Approach 2: `puiForm` with `enableDirtyFormNavigationGuard` (Recommended)

The simpler variant is the `puiForm` directive with `enableDirtyFormNavigationGuard`:

```html
<!-- sample-page.component.html -->
<form [formGroup]="sampleForm" puiForm [enableDirtyFormNavigationGuard]="true">
  ...
</form>
```

This automatically tracks the dirty state of the `FormGroup` and enables/disables the dirty guard accordingly.

## Integration Commands, StatusService, DirtyGuard

Here's an example with a button that has a command based on a form group that saves data and checks validation and dirty state.

**Note**: This example uses components from the Kanton-Bern `practices-ui-ktbe` component library.
If a different component library is used, the components must be adapted accordingly, or own implementations of the underlying features must be used.

```html
<button
  puibeButton
  [clickCommand]="trySaveCommandSignal()"
  [commandOptions]="{ status: {statusCategory: 'action-save'} }"
  variant="primary"
>
  Save
</button>
<button
  puibeButton
  [clickCommand]="trySaveCommandSignal()"
  [commandArgs]="{ navigateBackToList: true }"
  [commandOptions]="{ status: {statusCategory: 'action-save'} }"
>
  Save and close
</button>

<form [formGroup]="sampleForm" puiForm [enableDirtyFormNavigationGuard]="true">
  ...
</form>
```

```ts
export class SampleFormComponent {
  readonly sampleForm = formGroup.withBuilder(({ control }) => ({
    name: control<string | null>(null),
  }));

  readonly saveCommand = command.actionSaveForm(
    this.sampleForm,
    async (args: { navigateBackToList: boolean }) => {
      await api.saveSample(this.sampleForm.value);

      if (args.navigateBackToList) {
        this.router.navigate(["/list"]);
      }
    }
  );
}
```

For everything to work, `providePracticesKtbe` must be configured in the `app.config.ts`.

Additionally, to display error messages and progress spinners, the `puibe-status-hub` must be instantiated globally in the application:

```html
<puibe-status-hub>
  <ng-container *puibeIfErrorStatus="let status">
    Something went wrong!
    <puibe-expansion-panel
      *ngIf="status.error?.stack ?? status.error?.message"
      caption="Details"
      class="grow-0 text-black"
      [enableContentScroll]="true"
    >
      <code *ngIf="status.error.stack" class="whitespace-pre">
        {{ status?.error.stack ?? status.error?.message }}</code
      >
    </puibe-expansion-panel>
  </ng-container>
</puibe-status-hub>
```

## Integration Commands, StatusService, DirtyGuard (Legacy)

**Note:** This variant is based on code that has already been **deprecated**.

The new constructs are integrated with each other.

A typical use case would be, for example, a save button that must perform validations, etc.:

```html
<!-- save-controls.component.html -->
<button
  puibeButton
  [clickCommand]="trySaveCommandSignal()"
  [commandOptions]="{ statusCategory: 'action-save' }"
  variant="primary"
>
  Save
</button>
<button
  puibeButton
  [clickCommand]="trySaveCommandSignal()"
  [commandArgs]="{ navigateBackToList: true }"
  [commandOptions]="{ statusCategory: 'action-save' }"
>
  Save and close
</button>
```

```ts
// Generic component that could be used from within your form page
export class SaveControlsComponent {
  private readonly _dirtyGuard = inject(PuibeGlobalDirtyGuardDirective);

  @Input() form: FormGroup;

  private _saveCommandSignal = signal<ICommand>(null);
  @Input() set saveCommand(value: ICommand) {
    // The `ICommand` interface allows passing raw functions or real commands.
    this._saveCommandSignal.set(value);
  }

  readonly trySaveCommandSignal = computed(() =>
    // Wrap the passed-in command and add the before- and after-execute handlers
    Command.from(this._saveCommandSignal(), {
      beforeExecuteHandler: this.onBeforeSave,
      afterExecuteHandler: this.onAfterSave,
    })
  );

  readonly onBeforeSave = (params?: { navigateBackToList: boolean }) => {
    if (this.form.invalid) {
      setTimeout(() => {
        // Find the first invalid control and bring it into view
        const firstInvalidControl = document.querySelector(
          "main [formcontrolname].ng-invalid"
        );
        if (firstInvalidControl) {
          firstInvalidControl.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }, 100);

      // Perform any extra validation before saving,
      // and if invalid throw an error to notify the user and cancel the operation.
      throw new InvalidFormularError(
        "Please make sure all form fields are valid!"
      );
    } else if (params?.navigateBackToList) {
      // Temporary disable dirty guard to allow navigation.
      this._dirtyGuard.disabled = true;
    }
  };

  readonly onAfterSave = (
    result: CommandAfterExecuteResult<{ navigateBackToList: boolean }>
  ) => {
    if (!result.error) {
      this.form.markAsPristine();
      this.form.markAsUntouched();

      if (result.args?.navigateBackToList) {
        this.router.navigate(["../"]); // Normally this would be configurable or done by the passed-in command itself
      }
    }
    // After save is complete/failed, re-enable the dirty guard.
    this._dirtyGuard.disabled = false;
  };
}
```

### Action Dialog (`practices-ui-ktbe`)

The `PuibeActionDialogService` facilitates prompting the user for a choice of options while staying within the flow of the code.

Example:

```ts
private readonly _actionDialog = inject(PuibeActionDialogService);

public async confirmUserHasReadTerms() {
    const result = await this._actionDialog.showAsync({
        title: 'Terms of service',
        content: 'Please confirm that you read this.',
        actions: [PUIBE_DIALOG_ACTIONS.CONFIRM, PUIBE_DIALOG_ACTIONS.CANCEL],
    });

    if (result === PUIBE_DIALOG_ACTIONS.CONFIRM) {
        // User has confirmed, continue....
    }
}
```

#### Presets

There are also presets for common actions:

```ts
onDelete = async (): Promise<void> => {
  const result = await this.actionDialogService.showAsync(
    PUIBE_DIALOG_PRESETS.confirmDelete(() =>
      this.someApiProxy.deleteSomething(id)
    )
  );

  // Result will either be `false`, if the user has canceled, or it will be the actual value returned by the `this.someApiProxy.deleteSomething` call.
  if (result) {
    // Do something with result...
    this.statusService.showSuccessMessage(
      `The item ${result.name} was deleted!`
    );
    this.navigateBackToList();
  }
};
```

#### Usage with commands

By the way, when combining action dialogs and commands, there is a shorthand syntax:

```ts
readonly deleteCommand = this.actionDialogService.createShowCommand(
    PUIBE_DIALOG_PRESETS.confirmDelete((id: number) =>
      this.someApiProxy.deleteSomething(id)
    )
);
```

```html
<button puibeButton [clickCommand]="deleteCommand" [commandArgs]="item.id">
  ...
</button>
```

#### Custom dialog template content

The content of the dialog can be a string, but also a custom `TemplateRef` or `Component`:

```ts
@Component(...)
class MyCustomTermsOfServiceComponent {
  readonly data = inject<SomeCustomData>(DIALOG_DATA);
  ...
}

...
this._actionDialog.showAsync({
    title: 'Terms of service',
    content: MyCustomTermsOfServiceComponent,
    actions: [PUIBE_DIALOG_ACTIONS.CONFIRM, PUIBE_DIALOG_ACTIONS.CANCEL],
}, {data: someCustomData});
```

#### Custom presets

If the presets do not suffice, it is possible to define custom templates.
The definition of the types is a bit cumbersome, but the benefit is that it results in a strongly typed API.

```ts
// Define a preset function (This is basically how the default `PUIBE_DIALOG_PRESETS` are defined)
const myCustomDeleteDialogPreset = <TResult, TArgs = void>(
  deleteAction: ICommand<TArgs, TResult>
): PuibeActionDialogConfig<
  typeof PUIBE_DIALOG_ACTIONS.DELETE | typeof PUIBE_DIALOG_ACTIONS.CANCEL,
  TResult | false,
  typeof PUIBE_DIALOG_ACTIONS,
  TArgs
> => ({
  actions: {
    DELETE: Command.from(deleteAction, { statusCategory: "action-delete" }),
    CANCEL: false,
  },
  titleKey: "Practices.Labels_Delete",
  contentKey: "Practices.Labels_DeletePrompt",
});

// The usage now is strongly typed and the compiler will help with the syntax.
const result = await this._actionDialog.showAsync(
  myCustomDeleteDialogPreset(() => deleteSomething())
);
```

If the available buttons in `PUIBE_DIALOG_ACTIONS` are not enough, you can also create your own actions template

```ts

// Create a custom button template
const customActionsTemplate = {
  CALCULATE_ANSWER: { label: "Calculate answer to everything", primary: true },
  CANCEL: PUIBE_DIALOG_ACTIONS.CANCEL,
} satisfies PuibeDialogActionsTemplates;

const myCustomActionsDialogPreset = <TResult, TArgs = void>(
  action: ICommand<TArgs, TResult>
): PuibeActionDialogConfig<
  typeof customActionsTemplate.CALCULATE_ANSWER | typeof customActionsTemplate.CANCEL,
  TResult | false,
  typeof customActionsTemplate,
  TArgs
> => ({
  actions: {
    CALCULATE_ANSWER: action,
    CANCEL: false,
  },
  ...
});
```
