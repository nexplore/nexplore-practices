import type { PuiChangeResult, PuiChangeSetDto } from '../change-review/change-set-dto';

export type PuiActionOrigin = 'user' | 'palette' | 'shortcut' | 'agent-webmcp' | 'agent-mcp' | 'agent-chat';
export type PuiActionSurface = 'palette' | 'shortcut' | 'toolbar' | 'menu' | 'webmcp' | 'mcp' | 'chat';
export interface PuiActionAnnotations {
    readonly readOnlyHint?: boolean;
    readonly consequentialHint?: boolean;
    readonly destructiveHint?: boolean;
    readonly idempotentHint?: boolean;
    readonly openWorldHint?: boolean;
}

export function isReadOnlyAction(annotations?: PuiActionAnnotations) {
    return annotations?.readOnlyHint === true && !annotations.consequentialHint && !annotations.destructiveHint;
}

export interface PuiToolContext {
    readonly signal: AbortSignal;
    readonly origin: PuiActionOrigin;
}

type SchemaResult<T> = { value: T; issues?: undefined } | { issues: readonly { message: string }[] };
/** Structural subset, so application actions need no schema package at runtime. */
export interface PuiStandardSchemaV1<T = unknown> {
    readonly '~standard': {
        readonly version: 1;
        readonly vendor: string;
        readonly validate: (value: unknown) => SchemaResult<T> | Promise<SchemaResult<T>>;
        readonly jsonSchema?: { input(options: { target: 'draft-2020-12' }): Record<string, unknown> };
    };
}

export interface PuiAction {
    readonly id: string;
    readonly title: string;
    readonly description?: string;
    readonly group?: string;
    readonly shortcut?: string;
    readonly scope?: HTMLElement;
    readonly allowInput?: boolean;
    readonly when?: () => boolean;
    /** Ordinary UI actions are private. Agent surfaces require explicit opt-in. */
    readonly surfaces?: readonly PuiActionSurface[];
    readonly input?: PuiStandardSchemaV1;
    readonly defaultInput?: () => unknown;
    readonly annotations?: PuiActionAnnotations;
    readonly children?: readonly PuiAction[];
    /** With a commit callback, run is a pure proposal. Otherwise a write runs only after approval. */
    readonly run?: (input: unknown, context: PuiToolContext) => unknown;
    readonly commit?: (
        input: unknown,
        ids: readonly string[],
        context: PuiToolContext
    ) => Promise<readonly PuiChangeResult[]>;
}

export type PuiActionSearch = (query: string, signal: AbortSignal) => Promise<readonly PuiAction[]>;

export function actionOn(action: PuiAction, surface: PuiActionSurface): boolean {
    return (
        (action.when?.() ?? true) &&
        (action.surfaces?.includes(surface) ?? !['chat', 'mcp', 'webmcp'].includes(surface))
    );
}

export interface PuiActionRequest {
    readonly title: string;
    readonly origin: PuiActionOrigin;
    readonly description?: string;
    readonly input?: unknown;
    readonly proposal?: PuiChangeSetDto;
}
