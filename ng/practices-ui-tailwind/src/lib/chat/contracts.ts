import type { Signal } from '@angular/core';
import type { PuiActionAnnotations, PuiActionRequest } from '../actions/action';
import type { PuiBatchReview } from '../change-review/batch-review';

export type PuiChatStatus = 'idle' | 'streaming' | 'running' | 'approval' | 'stopped' | 'error';
export interface PuiChatUsage {
    readonly inputTokens: number;
    readonly outputTokens: number;
}
export interface PuiChatText {
    readonly type: 'text';
    readonly text: string;
}
export interface PuiChatReasoning {
    readonly type: 'reasoning';
    readonly text: string;
}
export interface PuiChatSource {
    readonly type: 'source';
    readonly title: string;
    readonly url: string;
}
export interface PuiChatFile {
    readonly type: 'file';
    readonly name: string;
    readonly mediaType: string;
    readonly url: string;
}
export interface PuiChatData {
    readonly type: 'data';
    readonly name: string;
    readonly data: unknown;
}
export interface PuiChatCall {
    readonly type: 'tool-call';
    readonly callId: string;
    readonly name: string;
    readonly input: Record<string, unknown>;
}
export type PuiChatToolState = 'queued' | 'approval' | 'running' | 'complete' | 'declined' | 'cancelled' | 'error';
export interface PuiChatToolResult {
    readonly data: unknown;
    readonly isError?: boolean;
    /** Presentation-only capability. Omitted from the transcript sent to the model. */
    readonly view?: unknown;
}
export interface PuiChatToolPart extends PuiChatCall {
    readonly state: PuiChatToolState;
    readonly result?: PuiChatToolResult;
}
export type PuiChatContent = PuiChatText | PuiChatReasoning | PuiChatSource | PuiChatFile | PuiChatData;
export type PuiChatPart = PuiChatContent | PuiChatToolPart;
/** Strings continue the conversation. An object starts a self-contained task with just its named tools. */
export type PuiChatPrompt = string | { readonly text: string; readonly allowedTools: readonly string[] };
export interface PuiChatMessage {
    readonly id: string;
    readonly role: 'user' | 'assistant';
    /** The model that produced this reply, even after the user switches models. */
    readonly modelId?: string;
    readonly parts: readonly PuiChatPart[];
    readonly usage?: PuiChatUsage;
}
export interface PuiChatApproval extends PuiActionRequest {
    readonly id: string;
    readonly callId: string;
    readonly name: string;
    readonly batch?: PuiBatchReview;
}
export interface PuiChatDecision {
    readonly id: string;
    readonly approved: boolean;
}

export interface PuiChatToolDefinition {
    readonly name: string;
    readonly description: string;
    readonly inputSchema: Record<string, unknown>;
}
export interface PuiChatTool extends PuiChatToolDefinition {
    readonly annotations?: PuiActionAnnotations;
    execute(input: Record<string, unknown>, signal: AbortSignal): Promise<PuiChatToolResult>;
}
export interface PuiChatToolSource {
    /** Read a signal here to refresh discovery when the available tools change. */
    tools(): readonly PuiChatTool[];
}

export interface PuiChatToolData {
    readonly role: 'tool';
    readonly trust: 'untrusted-data';
    readonly callId: string;
    readonly name: string;
    readonly text: string;
    readonly truncated: boolean;
    readonly isError: boolean;
}
/** Model-facing transcript, independent of presentation and approval state. */
export type PuiChatTurn =
    | { readonly role: 'user'; readonly parts: readonly (PuiChatText | PuiChatFile)[] }
    | { readonly role: 'assistant'; readonly parts: readonly (PuiChatText | PuiChatCall)[] }
    | PuiChatToolData;

export interface PuiChatRequest {
    readonly messages: readonly PuiChatTurn[];
    readonly tools: readonly PuiChatToolDefinition[];
    readonly context: string;
    readonly signal: AbortSignal;
}
export type PuiChatEvent =
    | PuiChatContent
    | PuiChatCall
    | { readonly type: 'tool-error'; readonly name: string; readonly error: string }
    | { readonly type: 'usage'; readonly usage: PuiChatUsage };

export interface PuiChatModel {
    readonly id: string;
    readonly capabilities: { readonly tools: boolean; readonly files?: boolean };
    stream(request: PuiChatRequest): AsyncIterable<PuiChatEvent>;
}
export interface PuiChatOptions {
    readonly model: PuiChatModel | Signal<PuiChatModel>;
    readonly sources?: readonly PuiChatToolSource[];
    readonly context?: string;
    /** Upper bounds per user turn and per result respectively. */
    readonly maxSteps?: number;
    readonly maxResultChars?: number;
}
