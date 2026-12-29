import { computed, DestroyRef, inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PuiAction, PuiActionRegistry, PuiChangeSetDto, PuiChatToolSummary } from '@nexplore/practices-ui-tailwind';
import { z } from 'zod';
import { Appearance, colorModes } from '../appearance';
import { GuideSession } from '../guide/guide-session';
import { bookmarkTargets, exactFeature, guideByRoute, GuideFeature } from '../guide/catalog-search';
import { catalog } from '../guide/features';
import { guidance } from '../guide/guidance';
import { searchComponents } from '../agent/guide.tool';
import { ChatLayout } from './chat-layout';

const openInput = z
    .strictObject({ name: z.string().trim().min(1).max(100) })
    .refine(({ name }) => !!exactFeature(name));
const saveInput = z
    .strictObject({ query: z.string().trim().min(1).max(240) })
    .refine(({ query }) => bookmarkTargets(query).length > 0);
function colorMode(value: string) {
    const requested = value.toLowerCase().replace(/\s+mode$/, '');
    return colorModes.find((mode) => mode.toLowerCase() === requested);
}
const modeInput = z.strictObject({
    mode: z
        .string()
        .trim()
        .max(16)
        .refine((value) => !!colorMode(value)),
});

export function guideSummary(name: string, input: unknown): PuiChatToolSummary | undefined {
    if (name === searchComponents.name) {
        const parsed = searchComponents.input.safeParse(input);
        return parsed.success ? { title: 'Component guide', description: searchComponents.description } : undefined;
    }
    if (name === 'current_page')
        return { title: 'Current page', description: 'Read the active guide entry and its alternatives.' };
    if (name === 'set_color_mode') {
        const args = modeInput.safeParse(input);
        const mode = args.success && colorMode(args.data.mode);
        if (!mode) return;
        return {
            title: 'Switch to ' + mode.toLowerCase() + ' mode',
            description:
                'This changes the entire guide. This browser will remember your choice. You can change it back in Appearance.',
            approveLabel: 'Switch mode',
        };
    }
    if (name === 'open_example') {
        const args = openInput.safeParse(input);
        const feature = args.success && exactFeature(args.data.name);
        return feature
            ? {
                  title: 'Open ' + feature.name,
                  description:
                      feature.description + ' The example opens in this tab. Your conversation stays available.',
                  approveLabel: 'Open example',
              }
            : undefined;
    }
    if (name === 'save_components')
        return { title: 'Save examples', description: 'Add the selected examples to Saved for this visit.' };
    return undefined;
}

export function bookmarkProposal(query: string, session: GuideSession): PuiChangeSetDto {
    const items = bookmarkTargets(query);
    if (!items.length) throw new Error('Name an example or a collection.');
    const existing = session.savedOrigins();
    return {
        version: 1,
        summary: 'Save examples for this visit',
        rows: items.map((item) => ({
            id: item.name,
            name: item.name,
            kind: existing.has(item) ? 'update' : 'add',
            changes: existing.has(item)
                ? [{ kind: 'note', text: 'Already in Saved. This bookmark will stay in place.' }]
                : [{ kind: 'add', label: item.group, text: item.description }],
        })),
    };
}

@Injectable()
export class GuideActions {
    private readonly router = inject(Router);
    private readonly layout = inject(ChatLayout);
    private readonly appearance = inject(Appearance);
    private readonly session = inject(GuideSession);
    readonly saved = this.session.saved;
    readonly current = computed(() => {
        const url = this.layout.page() ? this.layout.returnUrl() : this.router.lastSuccessfulNavigation()?.finalUrl;
        const path = url?.root.children.primary?.segments[0]?.path;
        return path ? guideByRoute.get('/' + path) : undefined;
    });

    constructor() {
        const registry = inject(PuiActionRegistry);
        const destroy = inject(DestroyRef);
        for (const action of this.actions()) destroy.onDestroy(registry.register(action));
    }

    open(item: GuideFeature) {
        return this.router.navigateByUrl(item.route);
    }
    async showCollection(name: string) {
        if (name !== 'All' && name !== 'Saved' && !catalog.some((entry) => entry.group === name)) return;
        if (this.router.url !== '/' && !(await this.router.navigateByUrl('/'))) return;
        this.session.query.set('');
        this.session.group.set(name);
    }
    describePage() {
        const item = this.current();
        // Only known guide data belongs in tool results. Never capture form values, notes, URLs or page markup.
        const preferences = {
            theme: this.appearance.theme(),
            colorMode: this.appearance.mode(),
            saved: this.saved().map((feature) => feature.name),
        };
        if (item) return { page: item.name, description: item.description, ...guidance[item.name], ...preferences };
        return {
            page: 'Component guide',
            collection: this.session.group(),
            examples: catalog.length,
            groups: [...new Set(catalog.map((item) => item.group))],
            ...preferences,
        };
    }

    private actions(): PuiAction[] {
        return [
            {
                id: 'current_page',
                title: 'Current page',
                surfaces: ['chat'],
                description: 'Get the current page and active theme.',
                input: z.strictObject({}),
                annotations: { readOnlyHint: true, openWorldHint: false },
                run: () => this.describePage(),
            },
            {
                id: 'open_example',
                title: 'Open example',
                surfaces: ['chat'],
                description: 'Open an example by name.',
                input: openInput,
                annotations: { readOnlyHint: false, consequentialHint: true, openWorldHint: false },
                run: async (input, ctx) => {
                    const item = exactFeature(openInput.parse(input).name);
                    if (!item) throw new Error('Unknown guide entry');
                    ctx.signal.throwIfAborted();
                    const opened =
                        (this.current() === item && !this.layout.page() && !this.layout.maximized()) ||
                        (await this.open(item));
                    if (!opened) throw new Error('Navigation did not finish');
                    return { example: item.name, opened };
                },
            },
            {
                id: 'save_components',
                title: 'Save examples',
                surfaces: ['chat'],
                description: 'Save examples by name or group.',
                input: saveInput,
                annotations: {
                    readOnlyHint: false,
                    consequentialHint: true,
                    idempotentHint: true,
                    openWorldHint: false,
                },
                run: (input) => bookmarkProposal(saveInput.parse(input).query, this.session),
                commit: async (input, ids, ctx) => {
                    const allowed = bookmarkTargets(saveInput.parse(input).query);
                    if (!ids.length || new Set(ids).size !== ids.length) throw new Error('Invalid selection');
                    const confirmed = ids.map((id) => {
                        const item = allowed.find((feature) => feature.name === id);
                        if (!item) throw new Error('Unknown example');
                        return item;
                    });
                    ctx.signal.throwIfAborted();
                    this.session.save(confirmed, ctx.origin);
                    return ids.map((id) => ({ id, status: 'applied' as const }));
                },
            },
            {
                id: 'set_color_mode',
                title: 'Switch color mode',
                surfaces: ['chat'],
                description: 'Switch this app to light, dark or system mode.',
                input: modeInput,
                annotations: { consequentialHint: true, idempotentHint: true, openWorldHint: false },
                run: (input, ctx) => {
                    const mode = colorMode(modeInput.parse(input).mode);
                    if (!mode) throw new Error('Unknown color mode');
                    ctx.signal.throwIfAborted();
                    this.appearance.setMode(mode, ctx.origin);
                    return { mode };
                },
            },
        ];
    }
}
