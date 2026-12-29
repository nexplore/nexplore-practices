import type { Signal, Type } from '@angular/core';
import type {
    PuiAction,
    PuiActionAnnotations,
    PuiActionSurface,
    PuiChangeResult,
    PuiChangeSetDto,
    PuiStandardSchemaV1,
    PuiToolContext,
} from '@nexplore/practices-ui-tailwind';
import { toolAnnotations, type ToolHints } from './tool-annotations';
export type { PuiToolContext } from '@nexplore/practices-ui-tailwind';

/** Standard Schema validation plus the Standard JSON Schema input converter. */
export interface PuiToolSchema<T = unknown> extends PuiStandardSchemaV1<T> {
    readonly '~standard': PuiStandardSchemaV1<T>['~standard'] & {
        readonly jsonSchema: { input(options: { target: 'draft-2020-12' }): Record<string, unknown> };
    };
}
export type PuiToolInput<S> = S extends PuiStandardSchemaV1<infer T> ? T : never;

/** A view must accept exactly the validated input and result, including optional fields. */
export interface PuiToolViewData<in out I, in out R> {
    readonly value: Signal<{ readonly input: I; readonly result: R } | undefined>;
    readonly invalid: Signal<boolean>;
}

export type PuiToolView<I, R> = () => Promise<Type<{ readonly tool: PuiToolViewData<I, R> }>>;

/** A portable tool consumed by the action registry and MCP server. Use defineAppTool to declare it. */
export interface PuiAppTool<S extends PuiToolSchema = PuiToolSchema, R = unknown> {
    readonly name: string;
    readonly title?: string;
    readonly description: string;
    readonly group?: string;
    readonly shortcut?: string;
    readonly surfaces?: readonly PuiActionSurface[];
    readonly when?: () => boolean;
    readonly input: S;
    readonly output?: PuiStandardSchemaV1<R>;
    readonly view?: PuiToolView<NoInfer<PuiToolInput<S>>, NoInfer<R>>;
    readonly annotations: PuiActionAnnotations;
    run(input: PuiToolInput<S>, ctx: PuiToolContext): Promise<R>;
    commit?(input: PuiToolInput<S>, ids: readonly string[], ctx: PuiToolContext): Promise<readonly PuiChangeResult[]>;
}

type Awaitable<T> = T | Promise<T>;
type Handler<S, R> = (input: NoInfer<PuiToolInput<S>>, ctx: PuiToolContext) => Awaitable<R>;
type Commit<S> = (
    input: NoInfer<PuiToolInput<S>>,
    ids: readonly string[],
    ctx: PuiToolContext
) => Awaitable<readonly PuiChangeResult[]>;

// Infer the input from its schema alone. Each handler must accept every validated value.
type Definition<S extends PuiToolSchema, R> = Omit<PuiAppTool<S, NoInfer<R>>, 'run' | 'commit' | 'annotations'> & {
    annotations?: ToolHints;
};
type Read<S extends PuiToolSchema, R> = Definition<S, R> & {
    read: Handler<S, R>;
    propose?: never;
    commit?: never;
    annotations?: ToolHints & { destructiveHint?: false };
};
type Proposal<S extends PuiToolSchema> = Definition<S, PuiChangeSetDto> & {
    propose: Handler<S, PuiChangeSetDto>;
    commit: Commit<S>;
    view: PuiToolView<NoInfer<PuiToolInput<S>>, PuiChangeSetDto>;
    read?: never;
    output?: never;
};
type WithView<S, O> = { output: O; view: PuiToolView<NoInfer<PuiToolInput<S>>, NoInfer<PuiToolInput<O>>> };
type ReadTool<S extends PuiToolSchema, R> = PuiAppTool<S, R> & {
    readonly annotations: { readonly readOnlyHint: true };
    readonly commit?: never;
};
type ProposalTool<S extends PuiToolSchema> = PuiAppTool<S, PuiChangeSetDto> & {
    readonly annotations: { readonly readOnlyHint: false; readonly consequentialHint: true };
    readonly commit: NonNullable<PuiAppTool<S>['commit']>;
    readonly view: Proposal<S>['view'];
};

/** Start with name, description, input and read. For changes, supply propose, view and commit instead of read. */
export function defineAppTool<S extends PuiToolSchema, R>(
    definition: Read<S, R> & { view?: never }
): ReadTool<S, R> & { readonly view?: never };
/** Preview a change set. Only a human decision can authorize its separate commit handler. */
export function defineAppTool<S extends PuiToolSchema>(definition: Proposal<S>): ProposalTool<S>;
/** Validate the result of a read with an output schema shared by the lazy view. */
export function defineAppTool<S extends PuiToolSchema, O extends PuiStandardSchemaV1>(
    definition: Read<S, PuiToolInput<O>> & WithView<S, O>
): ReadTool<S, PuiToolInput<O>> & Readonly<WithView<S, O>>;
export function defineAppTool<S extends PuiToolSchema, R>(
    definition: Definition<S, R> & {
        read?: Handler<S, R>;
        propose?: Handler<S, R>;
        commit?: Commit<S>;
    }
): PuiAppTool<S, R> {
    const { read, propose, commit, annotations, ...options } = definition;
    if (!/^[\w-][\w.-]{0,119}$/.test(options.name) || options.name.endsWith('.commit'))
        throw new TypeError('Invalid or reserved tool name');
    if (options.view !== undefined && typeof options.view !== 'function')
        throw new TypeError('Expected a lazy tool view');
    const handler = read ?? propose;
    if (typeof handler !== 'function' || (commit !== undefined && typeof commit !== 'function'))
        throw new TypeError('Expected a tool handler');
    return Object.freeze<PuiAppTool<S, R>>({
        ...options,
        annotations: toolAnnotations(definition, annotations),
        async run(input, ctx) {
            ctx.signal.throwIfAborted();
            return handler(input, ctx);
        },
        commit:
            commit &&
            (async (input, ids, ctx) => {
                ctx.signal.throwIfAborted();
                return commit(input, ids, ctx);
            }),
    });
}

export function toolInputSchema(input: PuiToolSchema): Record<string, unknown> {
    return input['~standard'].jsonSchema.input({ target: 'draft-2020-12' });
}

export async function validateToolValue<T>(schema: PuiStandardSchemaV1<T>, value: unknown): Promise<T> {
    const result = await schema['~standard'].validate(value);
    if (!('value' in result) || result.issues) throw new TypeError('Invalid tool data');
    return result.value;
}

/** The registry owns validation, visibility, activity and confirmation for in-tab actions. */
export function appToolAction<T extends Omit<PuiAppTool, 'view'>>(
    tool: T,
    defaultInput?: () => PuiToolInput<T['input']>
): Omit<PuiAction, 'run' | 'input'> & {
    readonly input: T['input'];
    run(input: unknown, context: PuiToolContext): ReturnType<T['run']>;
};
export function appToolAction(
    tool: Omit<PuiAppTool, 'view'>,
    defaultInput?: () => unknown
): PuiAction & Required<Pick<PuiAction, 'run'>> {
    return {
        id: tool.name,
        title: tool.title ?? tool.name,
        description: tool.description,
        group: tool.group,
        shortcut: tool.shortcut,
        when: tool.when,
        input: tool.input,
        defaultInput,
        surfaces: tool.surfaces ?? ['palette', 'shortcut', 'toolbar', 'menu', 'webmcp', 'mcp', 'chat'],
        annotations: tool.annotations,
        async run(input, context) {
            const result = await tool.run(input, context);
            return tool.output ? validateToolValue(tool.output, result) : result;
        },
        commit: tool.commit,
    };
}
