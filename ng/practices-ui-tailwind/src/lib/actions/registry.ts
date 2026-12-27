import { computed, DestroyRef, Directive, DOCUMENT, inject, Injectable, input, signal, untracked } from '@angular/core';
import { isPuiChangeSet } from '../change-review/change-set-dto';
import { PuiBatchReview } from '../change-review/batch-review';
import { actionOn, isReadOnlyAction, PuiAction, PuiActionOrigin, PuiActionSearch, PuiActionSurface } from './action';
import { PuiAgentActivity } from './activity';
import { presentAction, PuiActionConfirm, PuiActionPresenter } from './confirmation';

export function shortcutKey(event: KeyboardEvent) {
    return [
        event.ctrlKey || event.metaKey ? 'mod' : '',
        event.altKey ? 'alt' : '',
        event.shiftKey && event.key !== '?' ? 'shift' : '',
        event.key.toLowerCase(),
    ]
        .filter(Boolean)
        .join('+');
}

const chord = (action: PuiAction) => action.shortcut?.trim().toLowerCase().replace(/\s+/g, ' ') ?? '';
const agentSurfaces = { 'agent-webmcp': 'webmcp', 'agent-mcp': 'mcp', 'agent-chat': 'chat' } as const;
const cancel = () => new DOMException('Action cancelled', 'AbortError');

@Injectable({ providedIn: 'root' })
export class PuiActionRegistry {
    private readonly items = signal<readonly PuiAction[]>([]);
    private readonly lifetimes = new Map<PuiAction, AbortController>();
    private readonly searches = signal<readonly PuiActionSearch[]>([]);
    private readonly history = signal<readonly string[]>([]);
    private readonly activity = inject(PuiAgentActivity);
    private readonly confirm = inject(PuiActionConfirm);
    private sequence = '';
    private expires = 0;
    readonly visible = computed(() => this.items().filter((action) => action.when?.() ?? true));
    readonly shortcuts = computed(() => this.forSurface('shortcut').filter((action) => !!action.shortcut));
    readonly providers = this.searches.asReadonly();
    readonly recent = this.history.asReadonly();

    constructor() {
        const doc = inject(DOCUMENT);
        const listener = (event: KeyboardEvent) => this.dispatch(event);
        doc.addEventListener('keydown', listener);
        inject(DestroyRef).onDestroy(() => {
            doc.removeEventListener('keydown', listener);
            this.lifetimes.forEach((lifetime) => lifetime.abort());
        });
    }

    forSurface(surface: PuiActionSurface) {
        return this.visible().filter((item) => actionOn(item, surface));
    }
    register(action: PuiAction) {
        const items = untracked(this.items);
        if (!action.id || items.some((item) => item.id === action.id)) throw new Error('Duplicate or empty action ID');
        const keys = chord(action);
        if (
            action.shortcut !== undefined &&
            (!keys ||
                items.some((other) => {
                    const existing = chord(other);
                    return (
                        existing &&
                        other.scope === action.scope &&
                        (keys === existing || keys.startsWith(existing + ' ') || existing.startsWith(keys + ' '))
                    );
                }))
        )
            throw new Error(`Shortcut conflict: ${keys}`);
        if (action.commit && isReadOnlyAction(action.annotations)) throw new Error('A read-only action cannot commit');
        const lifetime = new AbortController();
        this.lifetimes.set(action, lifetime);
        this.items.update((previous) => [...previous, action]);
        return () => {
            if (lifetime.signal.aborted) return;
            lifetime.abort();
            this.lifetimes.delete(action);
            this.items.update((previous) => previous.filter((item) => item !== action));
        };
    }
    searchWith(provider: PuiActionSearch) {
        this.searches.update((items) => [...items, provider]);
        return () => this.searches.update((items) => items.filter((item) => item !== provider));
    }

    /** UI event handler. Programmatic callers use execute to receive the result or rejection. */
    trigger(action: PuiAction, origin: 'user' | 'palette' | 'shortcut' = 'user') {
        this.lastError.set(undefined);
        void this.execute(action, origin, action.defaultInput?.()).catch((error) => {
            if (error?.name !== 'AbortError') this.lastError.set({ id: action.id, error });
        });
    }
    readonly lastError = signal<{ id: string; error: unknown } | undefined>(undefined);

    async execute(
        action: PuiAction,
        origin: PuiActionOrigin = 'user',
        args?: unknown,
        abort?: AbortSignal,
        present?: PuiActionPresenter
    ) {
        const lifetime = this.lifetimes.get(action)?.signal;
        const signals = [lifetime, abort].filter((item): item is AbortSignal => !!item);
        const signal = AbortSignal.any(signals);
        const surface =
            origin === 'user'
                ? undefined
                : origin === 'palette' || origin === 'shortcut'
                  ? origin
                  : agentSurfaces[origin];
        const check = () => {
            if (
                signal.aborted ||
                action.when?.() === false ||
                (surface && !actionOn(action, surface)) ||
                (!lifetime && origin !== 'palette')
            )
                throw cancel();
        };
        check();
        if (!action.run) throw new Error('Action has no handler');
        let input = args;
        if (action.input) {
            const parsed = await action.input['~standard'].validate(args);
            if (!('value' in parsed) || parsed.issues) throw new TypeError('Invalid action input');
            input = parsed.value;
        }
        check();
        const status = this.activity.start(action, origin);
        const context = { signal, origin };
        const request = { title: action.title, description: action.description, input, origin };
        const ask = (batch?: PuiBatchReview) => {
            const details = { ...request, proposal: batch?.proposal };
            return present
                ? presentAction(present, details, signal, batch)
                : this.confirm.request(details, signal, batch);
        };
        try {
            let result: unknown;
            if (action.commit) {
                const proposal = await action.run(input, context);
                check();
                if (!isPuiChangeSet(proposal)) throw new TypeError('Invalid proposal');
                const commit = action.commit;
                const batch = new PuiBatchReview(proposal, (ids, stop) => {
                    check();
                    return commit(input, ids, { origin, signal: AbortSignal.any([stop, signal]) });
                });
                status('review');
                if (!(await ask(batch))) throw cancel();
                signal.throwIfAborted();
                result = batch.results();
                status(batch.failed() ? 'failed' : 'applied');
            } else {
                if (!isReadOnlyAction(action.annotations)) {
                    status('review');
                    if (!(await ask())) throw cancel();
                    check();
                    status('running');
                }
                result = await action.run(input, context);
                signal.throwIfAborted();
                status('applied');
            }
            this.history.update((ids) => [action.id, ...ids.filter((id) => id !== action.id)].slice(0, 5));
            return result;
        } catch (error) {
            status(
                signal.aborted || (error instanceof DOMException && error.name === 'AbortError')
                    ? 'cancelled'
                    : 'failed'
            );
            throw error;
        }
    }

    dispatch(event: KeyboardEvent) {
        if (
            event.defaultPrevented ||
            event.isComposing ||
            event.repeat ||
            ['Shift', 'Control', 'Meta', 'Alt'].includes(event.key)
        )
            return;
        const target = event.target instanceof Element ? event.target : null;
        const items = this.shortcuts().filter(
            (item) =>
                (!item.scope || item.scope.contains(target)) &&
                (item.allowInput ||
                    !target?.closest(
                        'input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]'
                    ))
        );
        const key = shortcutKey(event);
        const now = Date.now();
        let sequence = this.sequence && now < this.expires ? `${this.sequence} ${key}` : key;
        const matches = (prefix: string) =>
            items.filter((item) => chord(item) === prefix || chord(item).startsWith(prefix + ' '));
        if (!matches(sequence).length) sequence = key;
        const found = matches(sequence);
        this.sequence = '';
        if (!found.length) return;
        event.preventDefault();
        const exact = found
            .filter((item) => chord(item) === sequence)
            .sort((left, right) =>
                !left.scope ? 1 : !right.scope ? -1 : left.scope.contains(right.scope) ? 1 : -1
            )[0];
        if (exact) this.trigger(exact, 'shortcut');
        else {
            this.sequence = sequence;
            this.expires = now + 1000;
        }
    }
}

@Directive({
    selector: 'button[puiAction]',
    host: { class: 'pui-action', '[attr.hidden]': 'action() ? null : ""', '(click)': 'activate()' },
    exportAs: 'puiAction',
})
export class PuiActionDirective {
    readonly id = input.required<string>({ alias: 'puiAction' });
    private readonly registry = inject(PuiActionRegistry);
    readonly action = computed(() => this.registry.visible().find((item) => item.id === this.id()));
    activate() {
        const action = this.action();
        if (action) this.registry.trigger(action);
    }
}
