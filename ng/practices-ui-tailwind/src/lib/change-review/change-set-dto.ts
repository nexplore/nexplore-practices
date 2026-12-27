import type { PuiDiff } from './diff';
import type { PuiDraft } from './drafts';

/** Display data only. A server must resolve IDs against its own authorized records on every apply. */
export interface PuiChangeRow {
    readonly id: string;
    readonly name: string;
    readonly kind: PuiDraft<unknown>['kind'];
    readonly changes: readonly PuiDiff[];
}

export interface PuiChangeSetDto {
    readonly version: 1;
    readonly summary: string;
    readonly rows: readonly PuiChangeRow[];
}

export interface PuiChangeResult {
    readonly id: string;
    readonly status: 'applied' | 'failed';
    readonly error?: string;
}

const text = { type: 'string' } as const;
const identifier = { ...text, minLength: 1 };
const record = (properties: Record<string, unknown>, required = Object.keys(properties)) =>
    ({ type: 'object', additionalProperties: false, properties, required }) as const;

function diff(kinds: string[], fields: Record<string, unknown>) {
    return record({ kind: { enum: kinds }, label: text, ...fields }, ['kind', ...Object.keys(fields)]);
}
const run = record({ kind: { enum: ['insert', 'delete', 'keep'] }, text });
const change = {
    oneOf: [
        diff(['value', 'status', 'move'], { from: text, to: text }),
        diff(['add', 'remove', 'note'], { text }),
        diff(['count'], { count: { type: 'integer', minimum: 0 } }),
        diff(['text'], { runs: { type: 'array', items: run } }),
    ],
};
const row = record({
    id: identifier,
    name: identifier,
    kind: { enum: ['add', 'update', 'remove'] },
    changes: { type: 'array', minItems: 1, items: change },
});
export const PUI_CHANGE_SET_SCHEMA = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...record({ version: { const: 1 }, summary: identifier, rows: { type: 'array', minItems: 1, items: row } }),
};

/** Validate the small JSON Schema vocabulary used above without a runtime schema dependency. */
function matches(
    value: unknown,
    schema: {
        const?: number;
        type?: string;
        enum?: readonly string[];
        minLength?: number;
        minItems?: number;
        minimum?: number;
        items?: unknown;
        oneOf?: readonly unknown[];
        properties?: Record<string, unknown>;
        required?: readonly string[];
    }
): boolean {
    if (schema.oneOf) return schema.oneOf.some((item) => matches(value, item as typeof schema));
    if (schema.const !== undefined) return value === schema.const;
    if (schema.enum) return typeof value === 'string' && schema.enum.includes(value);
    if (schema.type === 'string') return typeof value === 'string' && value.length >= (schema.minLength ?? 0);
    if (schema.type === 'integer')
        return typeof value === 'number' && Number.isInteger(value) && value >= (schema.minimum ?? 0);
    if (schema.type === 'array')
        return (
            Array.isArray(value) &&
            value.length >= (schema.minItems ?? 0) &&
            value.every((item) => matches(item, schema.items as typeof schema))
        );
    const fields = schema.properties;
    if (!fields || !value || typeof value !== 'object' || Array.isArray(value)) return false;
    const own = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);
    return (
        !!schema.required?.every((key) => own(value, key)) &&
        Object.entries(value).every(([key, item]) => own(fields, key) && matches(item, fields[key] as typeof schema))
    );
}

export function isPuiChangeSet(value: unknown): value is PuiChangeSetDto {
    if (!matches(value, PUI_CHANGE_SET_SCHEMA)) return false;
    const rows = (value as PuiChangeSetDto).rows;
    return new Set(rows.map((item) => item.id)).size === rows.length;
}
