import { inject, Injectable, InjectionToken, Provider, Type } from '@angular/core';
import { PuiBuiltInIconName, PuiIconName } from './icon-names';

/** Raw SVG markup definition. Prefer `currentColor` for stroke/fill so color tokens apply automatically. */
export interface PuiSvgIconDefinition {
    readonly kind: 'svg';
    readonly svg: string;
}

/** SVG `<symbol>` reference rendered via `<svg><use href="..."></use></svg>`. */
export interface PuiSpriteIconDefinition {
    readonly kind: 'sprite';
    readonly href: string;
    readonly viewBox?: string;
}

/** External image or SVG URL rendered via `<img>`. */
export interface PuiUrlIconDefinition {
    readonly kind: 'url';
    readonly url: string;
}

/** Standalone Angular component rendered dynamically via `NgComponentOutlet`. */
export interface PuiComponentIconDefinition {
    readonly kind: 'component';
    readonly component: Type<unknown>;
    readonly inputs?: Record<string, unknown>;
}

/** Resolved representation of an icon rendered by `<pui-icon>`. */
export type PuiIconDefinition =
    | PuiSvgIconDefinition
    | PuiSpriteIconDefinition
    | PuiUrlIconDefinition
    | PuiComponentIconDefinition;

/** Shorthand accepted by `provideIcons()` and resolvers: a full definition or a raw `<svg>...</svg>` string. */
export type PuiIconInput = PuiIconDefinition | string;

/** Map of semantic icon names to icon definitions or raw SVG strings. */
export type PuiIconMap = Partial<Record<PuiBuiltInIconName, PuiIconInput>> & Record<string, PuiIconInput | undefined>;

/** Function resolving a semantic icon name to an icon definition, or `null`/`undefined` to fall through. */
export type PuiIconResolver = (name: PuiIconName) => PuiIconInput | null | undefined;

/** Multi-provider token holding icon resolvers registered at a given injector level. */
export const PUI_ICON_RESOLVERS = new InjectionToken<readonly PuiIconResolver[]>('PUI_ICON_RESOLVERS');

/**
 * Normalizes a resolver return value into a typed `PuiIconDefinition`.
 */
export function normalizeIconDefinition(input: PuiIconInput | null | undefined): PuiIconDefinition | null {
    if (!input) {
        return null;
    }
    if (typeof input === 'string') {
        return { kind: 'svg', svg: input };
    }
    return input;
}

/**
 * Hierarchical icon resolver registry.
 *
 * Resolves icon names by walking resolvers registered on the current injector in reverse registration order
 * (so later providers override earlier ones), then falling back to any parent injector's `PuiIconRegistry`.
 * Both environment injectors (app root, lazy routes) and element injectors (component subtrees) compose cleanly.
 */
@Injectable({ providedIn: 'root' })
export class PuiIconRegistry {
    private readonly _localResolvers = inject(PUI_ICON_RESOLVERS, { self: true, optional: true }) ?? [];
    private readonly _parent = inject(PuiIconRegistry, { skipSelf: true, optional: true });

    resolve(name: PuiIconName): PuiIconDefinition | null {
        for (let i = this._localResolvers.length - 1; i >= 0; i--) {
            const resolved = normalizeIconDefinition(this._localResolvers[i](name));
            if (resolved) {
                return resolved;
            }
        }
        return this._parent?.resolve(name) ?? null;
    }
}

/**
 * Registers a custom icon resolver function at the current injector (app root, route, or component subtree).
 *
 * Later resolvers take precedence over earlier ones and fall through when returning `null` or `undefined`.
 */
export function provideIconResolver(resolver: PuiIconResolver): Provider[] {
    return [
        { provide: PUI_ICON_RESOLVERS, useValue: resolver, multi: true },
        PuiIconRegistry,
    ];
}

/**
 * Registers a static map of semantic icon names at the current injector (app root, route, or component subtree).
 *
 * Can be called multiple times to layer overrides on top of an icon pack.
 */
export function provideIcons(icons: PuiIconMap): Provider[] {
    return provideIconResolver((name) => icons[name]);
}
