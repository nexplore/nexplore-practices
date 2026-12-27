import type { McpUiHostContext, McpUiStyleVariableKey, McpUiStyles } from '@modelcontextprotocol/ext-apps';

/** Both sides use the same pairs. The host supplies surfaces and typography, never the product accent. */
export const PUI_MCP_THEME_TOKENS = {
    '--background': '--color-background-primary',
    '--surface': '--color-background-primary',
    '--surface-subtle': '--color-background-secondary',
    '--muted': '--color-background-tertiary',
    '--foreground': '--color-text-primary',
    '--surface-foreground': '--color-text-primary',
    '--muted-foreground': '--color-text-secondary',
    '--border': '--color-border-primary',
    '--input': '--color-border-secondary',
    '--destructive': '--color-text-danger',
    '--success': '--color-text-success',
    '--font-family-sans': '--font-sans',
    '--text-size-xs': '--font-text-xs-size',
    '--text-size-sm': '--font-text-sm-size',
    '--radius-size-surface-sm': '--border-radius-sm',
    '--radius-size-surface-md': '--border-radius-md',
    '--radius-size-surface-lg': '--border-radius-lg',
} as const satisfies Record<string, McpUiStyleVariableKey>;

export function mcpHostVariables(styles: Pick<CSSStyleDeclaration, 'getPropertyValue'>): McpUiStyles {
    const variables = {} as McpUiStyles;
    for (const [token, key] of Object.entries(PUI_MCP_THEME_TOKENS)) {
        const value = styles.getPropertyValue(token).trim();
        if (value && !variables[key]) variables[key] = value;
    }
    return variables;
}

/** Scope to the view root. Remove stale overrides so the light/dark theme can supply missing values. */
export function applyMcpTheme(root: HTMLElement, context: McpUiHostContext) {
    const theme = context.theme;
    if (theme === 'light' || theme === 'dark') {
        root.dataset['theme'] = theme;
        root.style.colorScheme = theme;
    } else {
        delete root.dataset['theme'];
        root.style.removeProperty('color-scheme');
    }
    const variables = context.styles?.variables;
    for (const [token, key] of Object.entries(PUI_MCP_THEME_TOKENS)) {
        const raw = variables?.[key];
        const value = typeof raw === 'string' ? raw.trim() : '';
        const property = key.startsWith('--color-')
            ? 'color'
            : key === '--font-sans'
              ? 'font-family'
              : key.startsWith('--border-radius')
                ? 'border-radius'
                : 'font-size';
        if (
            value &&
            !/[;{}\\]|(?:url|var|image|attr)\s*\(/i.test(value) &&
            (typeof CSS === 'undefined' || !CSS.supports || CSS.supports(property, value))
        )
            root.style.setProperty(token, value);
        else root.style.removeProperty(token);
    }
}
