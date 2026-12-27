import type { PuiChatEvent, PuiChatRequest } from '@nexplore/practices-ui-tailwind';

export type LfmCommand =
    | { type: 'load' }
    | { type: 'stop'; id: number }
    | { type: 'generate'; id: number; request: Omit<PuiChatRequest, 'signal'> };
export type LfmReply =
    | { type: 'progress'; value: number }
    | { type: 'ready' }
    | { type: 'error' }
    | { type: 'event'; id: number; event: PuiChatEvent }
    | { type: 'done'; id: number };
