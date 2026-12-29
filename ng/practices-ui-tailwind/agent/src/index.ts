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

// Function properties enforce strict parameter checking at definition time. Handlers must
// accept every value the input schema can produce, including in a proposal's commit step.
type ToolDefinition<S extends PuiToolSchema, R> = Omit<PuiAppTool<S, R>, 'run' | 'commit'> & {
    readonly run: (input: NoInfer<PuiToolInput<S>>, ctx: PuiToolContext) => Promise<R>;
};
type ReadTool<S extends PuiToolSchema, R> = ToolDefinition<S, R> & {
    annotations: { readOnlyHint: true; consequentialHint?: false; destructiveHint?: false };
    commit?: never;
};
type ReadViewTool<S extends PuiToolSchema, O extends PuiStandardSchemaV1> = ReadTool<S, PuiToolInput<O>> & {
    readonly output: O;
    readonly view: PuiToolView<NoInfer<PuiToolInput<S>>, NoInfer<PuiToolInput<O>>>;
};
type ProposalTool<S extends PuiToolSchema> = ToolDefinition<S, PuiChangeSetDto> & {
    annotations: { readOnlyHint?: false; consequentialHint: true };
    readonly commit: (
        input: NoInfer<PuiToolInput<S>>,
        ids: readonly string[],
        ctx: PuiToolContext
    ) => Promise<readonly PuiChangeResult[]>;
    readonly view: PuiToolView<NoInfer<PuiToolInput<S>>, PuiChangeSetDto>;
};

export function defineAppTool<S extends PuiToolSchema, R>(
    definition: ReadTool<S, R> & { view?: never }
): ReadTool<S, R> & { view?: never };
export function defineAppTool<S extends PuiToolSchema>(definition: ProposalTool<S>): ProposalTool<S>;
export function defineAppTool<S extends PuiToolSchema, O extends PuiStandardSchemaV1>(
    definition: ReadViewTool<S, O>
): ReadViewTool<S, O>;
export function defineAppTool<S extends PuiToolSchema, R>(definition: PuiAppTool<S, R>): PuiAppTool<S, R> {
    if (!/^[\w-][\w.-]{0,119}$/.test(definition.name) || definition.name.endsWith('.commit'))
        throw new TypeError('Invalid or reserved tool name');
    if (definition.view !== undefined && typeof definition.view !== 'function')
        throw new TypeError('Expected a lazy tool view');
    const { readOnlyHint, consequentialHint, destructiveHint } = definition.annotations;
    if (
        readOnlyHint
            ? consequentialHint || destructiveHint || definition.commit || (definition.view && !definition.output)
            : !consequentialHint || !definition.commit || !definition.view
    )
        throw new TypeError('Inconsistent tool annotations');
    return Object.freeze(definition);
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
