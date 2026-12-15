# Theming & Design Tokens

`@nexplore/practices-ui-tailwind` uses a three-layer CSS custom property architecture mapped into Tailwind CSS 4 via `@theme inline`. Components consume only semantic or component tokens, so light mode, dark mode, and custom brand themes work purely through CSS variables with zero component changes.

## Layers

1. **Primitive (`--primitive-*`)** — Raw color scales and shadow alphas declared in `:root`. Never exposed in `@theme inline` and never referenced by components.
2. **Semantic (`--<role>`)** — Role-based tokens declared in `:root` (light default) and overridden in `.dark, [data-theme='dark']`. Mapped into Tailwind 4 utilities via `@theme inline` (`--color-*`, `--text-*`, `--leading-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--ease-*`, `--animate-*`).
3. **Component (`--<component>-*`)** — Narrow overrides only where themes differ per component (buttons, control action buttons, scrollbars, arrowtips). Component tokens reference Layer 2 semantic tokens, never primitives.

## Naming Pattern

- **kebab-case, role-first**: `--surface`, `--surface-hover`, `--border-muted`, `--shadow-sticky-header`.
- **Foreground pairs**: every filled surface/role pairs `X` with `X-foreground` (e.g. `--primary` / `--primary-foreground`, `--destructive` / `--destructive-foreground`, `--surface` / `--surface-foreground`, `--accent` / `--accent-foreground`, `--button-primary` / `--button-primary-foreground`).
- **Explicit state suffixes**: `-hover`, `-subtle`, `-strong`, `-tint`, `-disabled`, `-placeholder`.
- **Semantic z-index & motion**: `z-sticky`, `z-dropdown`, `z-header`, `z-overlay`, `z-modal`, `z-toast`; `duration-fast`, `duration-normal`, `duration-slow`, `ease-bounce`.
- **Density & touch targets**: themes provide the default type and spacing. Use `data-density="compact"` or `data-density="comfortable"` on a region for fixed spacing presets (`--space-control`, cell padding, card padding and stack gaps). These do not change `--size-touch-min`. Use `pui-touch-target` and `p-safe` / `pt-safe` / `pb-safe` / `inset-safe` for touch targets and viewport safe areas.
- **Container-query tiers**: `--container-compact` (`37.5rem`), `--container-medium` (`56.25rem`), `--container-expanded` (`75rem`) for `@container`-driven responsive shells and grids.

## Do / Don't

| Do                                                                                                            | Don't                                                                        |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Use semantic utilities (`bg-surface`, `text-foreground`, `border-border`, `text-destructive`, `outline-ring`) | Use raw colors (`bg-white`, `text-black`, `bg-red-500`, `#fff`, `rgba(...)`) |
| Pair surfaces with their foreground token (`bg-primary text-primary-foreground`)                              | Mix raw white/black text onto colored surfaces                               |
| Use semantic spacing, shadow, motion, and z-index tokens (`z-sticky`, `shadow-flyout`, `duration-normal`)     | Use arbitrary bracket values (`z-[1002]`, `p-[0.625rem]`, `shadow-[...]`)    |
| Keep primitives private to `:root` in theme files                                                             | Reference `--primitive-*` in components or expose primitives in `@theme`     |

These rules are enforced at error level by ESLint (`eslint.config.js`) and Stylelint (`stylelint.config.cjs`), plus theme structure in `schematics/ng-add/themes.spec.ts` and CSS layer cascade verification in `src/lib/consumer-styleability.spec.ts`.

## Overriding Styles

Every library component and directive places a single static `pui-<name>` class on its host (for example `pui-button`, `pui-table`, `pui-combobox`) and reflects variants, sizes, and states through `data-*` / `aria-*` attributes. All default library styles live inside `@layer components`, in a stylesheet next to each component (see [Where the styles live](#where-the-styles-live)).

- **Host overrides**: add any Tailwind utility directly to the host (for example `<button puiButton class="px-6 bg-accent">`). Because Tailwind CSS 4 places utilities in `@layer utilities`, consumer utilities always win over `@layer components` without `!important`, `tailwind-merge`, or `cn()`. Never bind `[class]` on a library host.
- **Deeper parts**: override semantic/component CSS variables on an ancestor (for example `--button-radius`, `--surface`), or target stable `pui-<name>__<part>` classes (for example `.pui-header-cell__sort-icon`, `.pui-button-arrows__content`) in your own CSS.

## Lint Rules

| Rule                                                          | Tool               | Enforces                                                                                                                                                                                                                                      |
| ------------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@angular-eslint/prefer-on-push-component-change-detection`   | ESLint (TS)        | `ChangeDetectionStrategy.OnPush` on every component                                                                                                                                                                                           |
| `@angular-eslint/prefer-signals`, `prefer-output-emitter-ref` | ESLint (TS)        | Signal inputs, outputs, and queries only (no legacy decorators)                                                                                                                                                                               |
| `@angular-eslint/prefer-standalone` + `no-restricted-syntax`  | ESLint (TS)        | Standalone only, no `@NgModule`, no inline component `styles`/`styleUrl`                                                                                                                                                                      |
| `@angular-eslint/prefer-host-metadata-property`               | ESLint (TS)        | `host: {}` metadata only (no `@HostBinding` / `@HostListener`)                                                                                                                                                                                |
| `no-restricted-imports`                                       | ESLint (TS)        | Signal Forms only (no CVA/`NgControl`/`FormControl`/`FormsModule`), no `@angular/animations`, no `@ngx-translate/core` outside `@nexplore/practices-ui-tailwind/translate`, `src/lib/util` isolation, RxJS restricted to documented allowlist |
| `pui/no-legacy-prefix` _(custom)_                             | ESLint (TS + HTML) | No legacy `PUIBE_` / `puibe-` / `PUIBE/` prefixes; use generic `PUI_` / `pui-` / `PUI/`                                                                                                                                                       |
| `pui/host-class-convention` _(custom)_                        | ESLint (TS)        | Single static `pui-*` host class, no `[class]` / `[class.*]` or raw utilities on host                                                                                                                                                         |
| `pui/no-tailwind-raw-values` _(custom)_                       | ESLint (TS + HTML) | No raw palette colors, color literals, `--primitive-*`, Tailwind 3 `*-opacity-*`, or arbitrary `[...]` values                                                                                                                                 |
| `pui/no-host-class-binding-override` _(custom)_               | ESLint (HTML)      | No `[class]` bindings on `pui-*` / `pui*` component hosts in library and sample templates                                                                                                                                                     |
| `pui/no-inline-svg-or-icon-url` _(custom)_                    | ESLint (TS + HTML) | No inline `<svg>` elements or icon URLs / SVG data URIs in library component templates; render icons via `<pui-icon>`                                                                                                                         |
| `@angular-eslint/template/*` (a11y suite)                     | ESLint (HTML)      | `alt-text`, `click-events-have-key-events`, `elements-content`, `interactive-supports-focus`, `role-has-required-aria`, `valid-aria`, `no-autofocus`, `no-positive-tabindex`, `table-scope`                                                   |
| `declaration-no-important`                                    | Stylelint (CSS)    | No `!important` in library CSS                                                                                                                                                                                                                |
| `pui/no-raw-colors` _(custom)_                                | Stylelint (CSS)    | No hex/rgb/hsl/named colors outside `--primitive-*` in theme files                                                                                                                                                                            |
| `pui/no-magic-numbers` _(custom)_                             | Stylelint (CSS)    | No raw `px`/`rem`/`ms`/numeric `z-index` magic numbers in library CSS                                                                                                                                                                         |
| `pui/component-styles-in-layer` _(custom)_                    | Stylelint (CSS)    | Top level per file: component stylesheets only `@layer components` + `@keyframes`; `base.css` only `@layer base`; `utilities.css` only `@utility` + `@keyframes`; `animations.css` only `@keyframes` + `@layer components`                    |
| `pui/no-component-styles-in-entry` _(custom)_                 | Stylelint (CSS)    | No style rules in the entry stylesheets (`tailwind.css`, `styles.css`, `portal.css`): imports only                                                                                                                                            |
| `pui/theme-custom-properties-only` _(custom)_                 | Stylelint (CSS)    | Theme files declare custom properties only (no `color-scheme`, keyframes or rules)                                                                                                                                                            |
| `pui/token-naming` _(custom)_                                 | Stylelint (CSS)    | Kebab-case custom properties, no duplicates, `X` / `X-foreground` pairing, no `--primitive-*` in `@theme`                                                                                                                                     |
| `pui/no-icon-url-in-css` _(custom)_                           | Stylelint (CSS)    | No CSS `url()` / `mask-image` icon assets outside `@font-face` in library stylesheets; provide icons via DI and `<pui-icon>`                                                                                                                  |

## Where the Styles Live

| File                                           | Contents                                                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/styles.css`                               | Complete stylesheet: `tailwindcss`, `theme.css`, `tailwind.css`                                             |
| `src/tailwind.css`                             | Entry point only: `@import` of the shared files and of every component stylesheet, in a fixed order         |
| `src/base.css`                                 | Element and typography defaults only (`@layer base`), incl. `color-scheme` of the dark theme                |
| `src/utilities.css`                            | Tailwind utilities on top of the tokens (`h1`–`h6`, `scrollbar-thin`, `arrowtip-*`, `z-*`, `duration-*`, …) |
| `src/animations.css`                           | Enter/leave keyframes and `pui-anim-*` classes shared by several components, imported last                  |
| `src/lib/<component>/<component>.css`          | Host and part styles of one core component, in `@layer components` (e.g. `lib/table/table.css`)             |
| `portal/src/portal.css` + `portal/src/lib/**`  | Optional portal stylesheet entry (`@nexplore/practices-ui-tailwind/portal.css`) and colocated portal styles |
| `src/theme.css`                                | All tokens: primitives, light and dark semantic/component tokens, `@theme inline`                           |
| `src/theme-ktbe.css`, `src/theme-nexplore.css` | `@import './theme.css'` plus only the tokens that differ                                                    |

The component stylesheets are part of the global Tailwind build (no Angular `styleUrl`): view encapsulation would add
attribute selectors, raise the specificity and skip Tailwind, so consumer utilities would no longer win.
`add-component` copies the stylesheet of a component and imports it from the app's global stylesheet.

## Switching Themes & Dark Mode

- **Built-in themes**: `theme.css` (Classic), `theme-nexplore.css` (Signalblau actions and Orange focus in light mode, a separate dark palette), `theme-ktbe.css` (choose via `ng add --theme <file>`).
- **Dark mode**: add `class="dark"` or `data-theme="dark"` on `<html>` or any subtree.
- **Custom theme**: import `theme.css` and override the semantic (or component) CSS variables that differ, on `:root` or a `[data-theme="..."]` selector—no component edits needed. A token overridden on `:root` that also has a dark value has to be declared again in `.dark, [data-theme='dark']` (both selectors have the same specificity, so the later `:root` would win in dark mode too):

```css
[data-theme='acme'] {
    --primary: #2563eb;
    --primary-hover: #1d4ed8;
    --primary-foreground: #ffffff;
    --ring: var(--primary);
    --button-radius: 0.5rem;
}
```

## Adding a Token

1. Add raw values (if needed) under Layer 1 (`--primitive-*`) in `theme.css`.
2. Add the semantic (Layer 2) or component (Layer 3) variable to `:root` and `.dark, [data-theme='dark']` in `theme.css`; add it to `theme-ktbe.css` / `theme-nexplore.css` only where their value differs.
3. Expose it in `@theme inline` (or `@utility` in `utilities.css` for z-index/duration utilities).
4. Run `nx lint practices-ui-tailwind`, `nx test practices-ui-tailwind`, and `nx run practices-ui-tailwind:test-schematics` to verify tokens, CSS layers, and theme parity.

## Shape and density

With a 16px root and a fine pointer, Classic uses 13px body text and a 28px control token, Nexplore 14px and 34px, KTBE 16px and 60px. These are tokens, not fixed heights for every control. Coarse pointers raise the minimum target token to at least 44px. Set `data-experience="touch"` on the document root to request generous spacing even with a mouse.

Use `--field-radius` and `--field-edge-width` for fields, `--button-radius` for actions and `--radius-size-surface-md` for cards. Navigation uses `--nav-item-radius`, `--nav-active-background` and `--nav-active-stripe` independently. KTBE pairs pill buttons with square navigation rows, a light sand selection and a 6px red stripe in light mode. Set `--font-family-sans` in the theme and load the font in the application.
