import { computed, Signal, signal, WritableSignal } from '@angular/core';

export type PuiDraft<T> = { id: string } & (
    { kind: 'add'; proposed: T } | { kind: 'update'; original: T; proposed: T } | { kind: 'remove'; original: T }
);

export class PuiDraftBatch<T> {
    private readonly _items: WritableSignal<readonly PuiDraft<T>[]>;
    private readonly _included: WritableSignal<ReadonlySet<string>>;
    readonly items: Signal<readonly PuiDraft<T>[]>;
    readonly selected = computed(() => this.items().filter((item) => this.includes(item.id)));

    constructor(items: readonly PuiDraft<T>[]) {
        if (new Set(items.map((item) => item.id)).size !== items.length) {
            throw new Error('Draft IDs must be unique');
        }
        this._items = signal<readonly PuiDraft<T>[]>([...items]);
        this.items = this._items.asReadonly();
        this._included = signal<ReadonlySet<string>>(
            new Set(items.filter((item) => item.kind !== 'remove').map((item) => item.id))
        );
    }

    includes(id: string): boolean {
        return this._included().has(id);
    }

    include(id: string, included: boolean): void {
        if (!this.items().some((item) => item.id === id)) throw new Error('Unknown draft');
        const next = new Set(this._included());
        if (included) next.add(id);
        else next.delete(id);
        this._included.set(next);
    }

    /** An explicit bulk selection leaves the initial opt-in for removals intact. */
    includeAll(included: boolean): void {
        this._included.set(new Set(included ? this.items().map((item) => item.id) : []));
    }

    edit(id: string, copy: (value: T) => T = (value) => structuredClone(value)) {
        const current = this.items().find((item) => item.id === id);
        if (!current || current.kind === 'remove') throw new Error('No editable draft');
        const model = signal(copy(current.proposed));
        let closed = false;
        return {
            model,
            cancel: () => {
                closed = true;
            },
            update: () => {
                if (closed || !this.items().includes(current)) throw new Error('Draft is no longer current');
                const proposed = copy(model());
                this._items.update((items) =>
                    items.map((item) => (item === current ? { ...current, proposed } : item))
                );
                closed = true;
            },
        };
    }
}
