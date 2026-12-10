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

## Do / Don't

| Do                                                                                                            | Don't                                                                        |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Use semantic utilities (`bg-surface`, `text-foreground`, `border-border`, `text-destructive`, `outline-ring`) | Use raw colors (`bg-white`, `text-black`, `bg-red-500`, `#fff`, `rgba(...)`) |
| Pair surfaces with their foreground token (`bg-primary text-primary-foreground`)                              | Mix raw white/black text onto colored surfaces                               |
| Use semantic spacing, shadow, motion, and z-index tokens (`z-sticky`, `shadow-flyout`, `duration-normal`)     | Use arbitrary bracket values (`z-[1002]`, `p-[0.625rem]`, `shadow-[...]`)    |
| Keep primitives private to `:root` in theme files                                                             | Reference `--primitive-*` in components or expose primitives in `@theme`     |

These rules are enforced at error level by ESLint (`eslint.config.js`) and Stylelint (`stylelint.config.cjs`), plus theme parity in `schematics/ng-add/themes.spec.ts` and CSS layer cascade verification in `src/lib/consumer-styleability.spec.ts`.

## Overriding Styles

Every library component and directive places a single static `pui-<name>` class on its host (for example `pui-button`, `pui-table-cell`, `pui-combobox`) and reflects variants, sizes, and states through `data-*` / `aria-*` attributes. All default library styles live inside `@layer components` in `src/tailwind.css`.

- **Host overrides**: add any Tailwind utility directly to the host (for example `<button puiButton class="px-6 bg-accent">`). Because Tailwind CSS 4 places utilities in `@layer utilities`, consumer utilities always win over `@layer components` without `!important`, `tailwind-merge`, or `cn()`. Never bind `[class]` on a library host.
- **Deeper parts**: override semantic/component CSS variables on an ancestor (for example `--button-radius`, `--surface`), or target stable `pui-<name>__<part>` classes (for example `.pui-table-sort__arrow`, `.pui-button-arrows__content`) in your own CSS.

## Lint Rules

| Rule                                                          | Tool               | Enforces                                                                                                                                                                                    |
| ------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@angular-eslint/prefer-on-push-component-change-detection`   | ESLint (TS)        | `ChangeDetectionStrategy.OnPush` on every component                                                                                                                                         |
| `@angular-eslint/prefer-signals`, `prefer-output-emitter-ref` | ESLint (TS)        | Signal inputs, outputs, and queries only (no legacy decorators)                                                                                                                             |
| `@angular-eslint/prefer-standalone` + `no-restricted-syntax`  | ESLint (TS)        | Standalone only, no `@NgModule`, no inline component `styles`/`styleUrl`                                                                                                                    |
| `@angular-eslint/prefer-host-metadata-property`               | ESLint (TS)        | `host: {}` metadata only (no `@HostBinding` / `@HostListener`)                                                                                                                              |
| `no-restricted-imports`                                       | ESLint (TS)        | Signal Forms only (no CVA/`NgControl`/`FormControl`/`FormsModule`), no `@angular/animations`, `src/lib/util` isolation, RxJS restricted to documented allowlist                             |
| `pui/host-class-convention` _(custom)_                        | ESLint (TS)        | Single static `pui-*` host class, no `[class]` / `[class.*]` or raw utilities on host                                                                                                       |
| `pui/no-tailwind-raw-values` _(custom)_                       | ESLint (TS + HTML) | No raw palette colors, color literals, `--primitive-*`, Tailwind 3 `*-opacity-*`, or arbitrary `[...]` values                                                                               |
| `pui/no-host-class-binding-override` _(custom)_               | ESLint (HTML)      | No `[class]` bindings on `pui-*` / `pui*` component hosts in library and sample templates                                                                                                   |
| `@angular-eslint/template/*` (a11y suite)                     | ESLint (HTML)      | `alt-text`, `click-events-have-key-events`, `elements-content`, `interactive-supports-focus`, `role-has-required-aria`, `valid-aria`, `no-autofocus`, `no-positive-tabindex`, `table-scope` |
| `declaration-no-important`                                    | Stylelint (CSS)    | No `!important` in library CSS                                                                                                                                                              |
| `pui/no-raw-colors` _(custom)_                                | Stylelint (CSS)    | No hex/rgb/hsl/named colors outside `--primitive-*` in theme files                                                                                                                          |
| `pui/no-magic-numbers` _(custom)_                             | Stylelint (CSS)    | No raw `px`/`rem`/`ms`/numeric `z-index` magic numbers in `tailwind.css`                                                                                                                    |
| `pui/component-styles-in-layer` _(custom)_                    | Stylelint (CSS)    | Library component styles only inside `@layer components` or `@layer base`                                                                                                                   |
| `pui/token-naming` _(custom)_                                 | Stylelint (CSS)    | Kebab-case custom properties, no duplicates, `X` / `X-foreground` pairing, no `--primitive-*` in `@theme`                                                                                   |

## Switching Themes & Dark Mode

- **Built-in themes**: `theme.css` (default), `theme-nexplore.css`, `theme-ktbe.css` (chosen via `ng add --theme <file>`).
- **Dark mode**: add `class="dark"` or `data-theme="dark"` on `<html>` or any subtree.
- **Custom theme**: override semantic (or component) CSS variables on `:root` or a `[data-theme="..."]` selector—no component edits needed:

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

1. Add raw values (if needed) under Layer 1 (`--primitive-*`) in `theme.css`, `theme-nexplore.css`, and `theme-ktbe.css`.
2. Add the semantic (Layer 2) or component (Layer 3) variable to `:root` and `.dark, [data-theme='dark']` in all three theme files.
3. Expose it in `@theme inline` (or `@utility` in `tailwind.css` for z-index/duration utilities).
4. Run `nx lint practices-ui-tailwind`, `nx test practices-ui-tailwind`, and `nx run practices-ui-tailwind:test-schematics` to verify tokens, CSS layers, and theme parity.
