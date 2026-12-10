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

These rules are enforced by unit tests in `src/lib/library-conventions.spec.ts` and `schematics/ng-add/themes.spec.ts`.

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
4. Run `nx test practices-ui-tailwind` and `nx run practices-ui-tailwind:test-schematics` to verify theme parity and token conventions.
