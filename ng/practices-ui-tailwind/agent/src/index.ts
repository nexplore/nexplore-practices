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
export interface PuiToolView {
    readonly module: string;
    readonly component: string;
}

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
    readonly view?: PuiToolView;
    readonly annotations: PuiActionAnnotations;
    run(input: PuiToolInput<S>, ctx: PuiToolContext): Promise<R>;
    commit?(input: PuiToolInput<S>, ids: readonly string[], ctx: PuiToolContext): Promise<readonly PuiChangeResult[]>;
}

type ReadTool<S extends PuiToolSchema, R> = PuiAppTool<S, R> & {
    annotations: { readOnlyHint: true; consequentialHint?: false; destructiveHint?: false };
    commit?: never;
};
type ProposalTool<S extends PuiToolSchema> = PuiAppTool<S, PuiChangeSetDto> & {
    annotations: { readOnlyHint?: false; consequentialHint: true };
    commit: NonNullable<PuiAppTool<S>['commit']>;
    view: PuiToolView;
};

export function defineAppTool<S extends PuiToolSchema, R>(definition: ReadTool<S, R>): ReadTool<S, R>;
export function defineAppTool<S extends PuiToolSchema>(definition: ProposalTool<S>): ProposalTool<S>;
export function defineAppTool(definition: PuiAppTool): PuiAppTool {
    if (!/^[\w-][\w.-]{0,119}$/.test(definition.name) || definition.name.endsWith('.commit'))
        throw new TypeError('Invalid or reserved tool name');
    const { readOnlyHint, consequentialHint, destructiveHint } = definition.annotations;
    if (
        readOnlyHint
            ? consequentialHint || destructiveHint || definition.commit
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
export function appToolAction(
    tool: PuiAppTool,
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
