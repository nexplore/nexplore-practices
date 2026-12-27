import type { PuiAction } from '../actions/action';
import type { PuiActionPresenter } from '../actions/confirmation';
import type { PuiActionRegistry } from '../actions/registry';
import type { PuiChatTool } from './contracts';

/** The action registry owns authorization and activity. The conversation only supplies its presenter. */
export class RegistryChatTool implements PuiChatTool {
    readonly name: string;
    readonly description: string;
    readonly inputSchema: Record<string, unknown>;
    readonly annotations;
    constructor(
        private readonly registry: PuiActionRegistry,
        private readonly action: PuiAction
    ) {
        this.name = action.id;
        this.description = action.description ?? action.title;
        this.annotations = action.annotations;
        this.inputSchema = action.input?.['~standard'].jsonSchema?.input({ target: 'draft-2020-12' }) ?? {
            type: 'object',
            properties: {},
            additionalProperties: false,
        };
    }

    async execute(input: Record<string, unknown>, signal: AbortSignal, present?: PuiActionPresenter) {
        return { data: await this.registry.execute(this.action, 'agent-chat', input, signal, present) };
    }
}
