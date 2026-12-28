# Pluggable Icons

`@nexplore/practices-ui-tailwind` components never hardcode SVGs or icon URLs. Every icon is referenced by a semantic role-first name (`PuiIconName`) and resolved at runtime through Angular dependency injection (`PuiIconRegistry`).

## Optional Icon Packs

Icon packs live in separate secondary entry points so unused packs (and unused individual icons) tree-shake out of your bundle completely:

| Pack   | Entry point                                    | Provider               | Notes                                                           |
| ------ | ---------------------------------------------- | ---------------------- | --------------------------------------------------------------- |
| Lucide | `@nexplore/practices-ui-tailwind/icons-lucide` | `provideLucideIcons()` | Neutral default (24x24 `currentColor` stroke SVGs, ISC license) |
| KTBE   | `@nexplore/practices-ui-tailwind/icons-ktbe`   | `provideKtbeIcons()`   | Optional KTBE icon set (moved out of library core)              |

Wire a pack in your application config (or pass it via `providePracticesTailwind({ icons })`):

```ts
import { providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';

export const appConfig: ApplicationConfig = {
    providers: [
        providePracticesTailwind({
            icons: provideLucideIcons(),
        }),
    ],
};
```

`ng add @nexplore/practices-ui-tailwind` asks which pack to wire (`--icon-pack lucide | ktbe | none`, default `lucide`).

## Provider Contract

```ts
export type PuiIconDefinition =
    | { readonly kind: 'svg'; readonly svg: string }
    | { readonly kind: 'sprite'; readonly href: string; readonly viewBox?: string }
    | { readonly kind: 'url'; readonly url: string }
    | { readonly kind: 'component'; readonly component: Type<unknown>; readonly inputs?: Record<string, unknown> };

export type PuiIconInput = PuiIconDefinition | string; // string shorthand -> { kind: 'svg', svg }
export type PuiIconMap = Partial<Record<PuiBuiltInIconName, PuiIconInput>> & Record<string, PuiIconInput | undefined>;
export type PuiIconResolver = (name: PuiIconName) => PuiIconInput | null | undefined;

export function provideIcons(icons: PuiIconMap): Provider[];
export function provideIconResolver(resolver: PuiIconResolver): Provider[];
```

Resolvers compose hierarchically:

- Within an injector, later providers take precedence over earlier ones; returning `null`/`undefined` falls through to the next resolver.
- Any route or component subtree can register `providers: [provideIcons(...)]` or `providers: [provideKtbeIcons()]` to override icons locally while falling back to parent injectors for everything else.

## Semantic Icon Names

| Category           | Names                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Directional & nav  | `chevron-down`, `chevron-right`, `chevron-left`, `chevron-up`, `chevrons-left`, `chevrons-right`, `arrow-right`, `arrow-left`                                                        |
| Sorting            | `sort-asc`, `sort-desc`, `sort-none`                                                                                                                                                 |
| Actions & controls | `close`, `check`, `minus`, `search`, `calendar`, `calendar-today`, `menu`, `more`, `home`, `upload`, `download`, `edit`, `file`, `login`, `logout`, `external-link`, `resize-handle` |
| Status & feedback  | `spinner`, `info`, `warning`, `error`, `success`                                                                                                                                     |

## Using `<pui-icon>`

```html
<!-- Decorative (default: aria-hidden="true") -->
<pui-icon name="search" size="s" class="text-muted-foreground" />

<!-- Meaningful (sets role="img" and aria-label) -->
<pui-icon name="warning" label="Unsaved changes" class="text-destructive" />
```

## Plugging In Any Icon Library

### Example 1: Material Symbols (Component Resolver)

```ts
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { provideIconResolver, PuiIconName } from '@nexplore/practices-ui-tailwind';

const MATERIAL_MAP: Partial<Record<PuiIconName, string>> = {
    'chevron-down': 'keyboard_arrow_down',
    'chevron-right': 'chevron_right',
    'chevron-left': 'chevron_left',
    close: 'close',
    search: 'search',
    calendar: 'calendar_today',
    menu: 'menu',
    home: 'home',
    warning: 'warning',
    error: 'error',
    success: 'check_circle',
};

@Component({
    selector: 'app-material-symbol',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<span class="material-symbols-outlined leading-none">{{ glyph() }}</span>`,
})
class MaterialSymbolComponent {
    readonly glyph = input.required<string>();
}

export const provideMaterialSymbols = () =>
    provideIconResolver((name) => {
        const glyph = MATERIAL_MAP[name];
        return glyph ? { kind: 'component', component: MaterialSymbolComponent, inputs: { glyph } } : null;
    });
```

### Example 2: SVG Sprite Sheet (Heroicons / Custom Sprite)

```ts
import { provideIconResolver } from '@nexplore/practices-ui-tailwind';

export const provideAppSpriteIcons = (spriteUrl = '/assets/icons-sprite.svg') =>
    provideIconResolver((name) => ({
        kind: 'sprite',
        href: `${spriteUrl}#${name}`,
        viewBox: '0 0 24 24',
    }));
```

## Attribution

The optional `@nexplore/practices-ui-tailwind/icons-lucide` pack uses icon paths from [Lucide](https://lucide.dev), licensed under the ISC License.
