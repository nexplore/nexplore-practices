import { Inject, Injectable, InjectionToken } from '@angular/core';
import { MissingTranslationHandler, MissingTranslationHandlerParams } from '@ngx-translate/core';

/**
 * Configuration for the CustomMissingTranslationHandler.
 *
 * @param {string} rewriteResourceConfig.rewriteTypeConfig.key - The resource type to rewrite from.
 * @param {string} rewriteResourceConfig.rewriteTypeConfig.key.rewriteTo - The resource type to rewrite to.
 * @param {string?} [rewriteResourceConfig.rewriteTypeConfig.key.fallbackTo] - The resource type to fallback to if `rewriteTo` does not work
 * @param {(key: string) => string} [rewriteResourceConfig.missingKeyTransformFn] - Optional function that transforms missing key e.g. wraps the key in brackets [{key}]. If not provided, no transformation is applied.
 * @example
 * // Configure the CustomMissingTranslationHandler to rewrite 'Practices' and 'Messages' resource types to 'App' and fallback to 'Shared'.
 * providePractices(
*   rewriteResourceConfig: {
        rewriteTypeConfig: {
            Practices: {
                rewriteTo: 'App',
                fallbackTo: 'Shared',
            },
            Messages: {
                rewriteTo: 'App',
                fallbackTo: 'Shared',
            },
        },
        missingKeyTransformFn: (key: string) => `[${key}]`,
    },
 * )
 */
export type RewriteResourceConfig = {
    rewriteTypeConfig: {
        [key: string]: {
            rewriteTo: string;
            fallbackTo?: string;
        };
    };
    missingKeyTransformFn?: (key: string) => string;
};

/** Maximum number of nested rewrites for one key, see {@link RewriteMissingTranslationHandler.handle}. */
const MAX_REWRITE_DEPTH = 10;

export const REWRITE_RESOURCE_CONFIG = new InjectionToken<RewriteResourceConfig>('RewriteResourceTypesConfig');

@Injectable()
export class RewriteMissingTranslationHandler extends MissingTranslationHandler {
    public constructor(@Inject(REWRITE_RESOURCE_CONFIG) private readonly _rewriteConfigs?: RewriteResourceConfig) {
        super();
    }

    /** Keys that this handler is resolving at the moment. */
    private readonly _keysInResolution = new Set<string>();

    /**
     * A rewritten key that is missing too calls the handler again, so a cyclic config would recurse forever.
     * Two guards treat such a key as missing instead:
     * - a key that is already being resolved stops a repeating cycle (e.g. `A -> B -> A`) right away.
     * - {@link MAX_REWRITE_DEPTH} stops a cycle where the keys grow and never repeat
     *   (e.g. `A -> B.Sub` and `B -> A`: `A.x -> B.Sub.x -> A.Sub.x -> B.Sub.Sub.x ...`).
     *   A depth limit alone would also stop a repeating cycle, but only after up to ~2^10 lookups, since every level
     *   tries both `rewriteTo` and `fallbackTo`.
     */
    public override handle(params: MissingTranslationHandlerParams) {
        const key = params.key;

        if (this._keysInResolution.has(key) || this._keysInResolution.size >= MAX_REWRITE_DEPTH) {
            return this._formatMissingKey(key);
        }

        this._keysInResolution.add(key);
        try {
            return this._resolve(params);
        } finally {
            this._keysInResolution.delete(key);
        }
    }

    private _resolve(params: MissingTranslationHandlerParams) {
        const rewriteConfig = this._rewriteConfigs?.rewriteTypeConfig;
        const key = params.key;

        if (rewriteConfig) {
            const segments = key.split('.');
            const prefix = segments.length > 0 ? segments[0] : undefined;

            if (prefix && rewriteConfig[prefix]) {
                const keyWithoutPrefix = segments.slice(1).join('.');

                const { rewriteTo, fallbackTo } = rewriteConfig[prefix];

                if (rewriteTo) {
                    const newKey = `${rewriteTo}.${keyWithoutPrefix}`;
                    const result = params.translateService.instant(newKey, params.interpolateParams);
                    if (this._isDefinedAndNotMissing(result, newKey)) {
                        return result;
                    }
                }

                if (fallbackTo) {
                    const newKey = `${fallbackTo}.${keyWithoutPrefix}`;
                    const result = params.translateService.instant(newKey, params.interpolateParams);
                    if (this._isDefinedAndNotMissing(result, newKey)) {
                        return result;
                    }
                }
            }
        }

        return this._formatMissingKey(params.key);
    }

    private _formatMissingKey(key: string) {
        const transformFn = this._rewriteConfigs?.missingKeyTransformFn;
        return transformFn ? transformFn(key) : key;
    }

    private _isDefinedAndNotMissing(value: string, prev: string): boolean {
        return typeof value !== 'undefined' && value !== null && value !== this._formatMissingKey(prev);
    }
}
