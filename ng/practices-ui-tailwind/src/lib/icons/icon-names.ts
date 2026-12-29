/**
 * Typed semantic icon names used by `@nexplore/practices-ui-tailwind` components.
 *
 * Names are role-first and kebab-case so any icon pack (Lucide, Material Symbols, Heroicons,
 * KTBE, SVG sprites, or custom Angular components) can satisfy them without touching component code.
 */
export const PUI_ICON_NAMES = [
    // Directional & navigation
    'chevron-down',
    'chevron-right',
    'chevron-left',
    'chevron-up',
    'chevrons-left',
    'chevrons-right',
    'arrow-right',
    'arrow-left',

    // Sorting
    'sort-asc',
    'sort-desc',
    'sort-none',

    // Actions & controls
    'close',
    'check',
    'minus',
    'search',
    'calendar',
    'calendar-today',
    'menu',
    'more',
    'pin',
    'home',
    'upload',
    'download',
    'edit',
    'file',
    'login',
    'logout',
    'external-link',
    'expand',
    'copy',
    'retry',
    'panel-dock',
    'panel-float',
    'stop',
    'resize-handle',

    // Status & feedback
    'spinner',
    'info',
    'warning',
    'error',
    'success',
] as const;

/** All built-in semantic icon names referenced by library components. */
export type PuiBuiltInIconName = (typeof PUI_ICON_NAMES)[number];

/**
 * Semantic icon name accepted by `<pui-icon>` and resolvers.
 * Autocompletes all built-in names while allowing application-specific names.
 */
export type PuiIconName = PuiBuiltInIconName | (string & {});
