import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import type { PuiActionOrigin, WorkspaceLayout } from '@nexplore/practices-ui-tailwind';
import type { Feature } from './features';

function initialWorkspace(): WorkspaceLayout {
    const tab = (title: string) => ({ id: title, title });
    return {
        kind: 'split',
        id: 'comparison',
        orientation: 'horizontal',
        ratio: 0.5,
        first: { kind: 'tabs', id: 'reading', active: 'Select', tabs: [tab('Select'), tab('Radio buttons')] },
        second: {
            kind: 'tabs',
            id: 'alternative',
            active: 'Combobox',
            tabs: [tab('Combobox'), tab('Multiselect combobox')],
        },
    };
}

@Injectable({ providedIn: 'root' })
export class GuideSession {
    readonly cards = signal(inject(DOCUMENT).documentElement.dataset.layout === 'touch');
    private readonly bookmarks = signal<ReadonlyMap<Feature, PuiActionOrigin>>(new Map());
    readonly savedOrigins = this.bookmarks.asReadonly();
    readonly saved = computed(() => [...this.bookmarks().keys()]);
    readonly notes = signal<Record<string, string>>({});
    readonly workspace = signal(initialWorkspace());
    readonly query = signal('');
    readonly group = signal('All');

    save(features: readonly Feature[], origin: PuiActionOrigin) {
        this.bookmarks.update((previous) => {
            const next = new Map(previous);
            for (const item of features) if (!next.has(item)) next.set(item, origin);
            return next;
        });
    }

    toggle(item: Feature) {
        if (!this.bookmarks().has(item)) return this.save([item], 'user');
        const next = new Map(this.bookmarks());
        next.delete(item);
        this.bookmarks.set(next);
    }
}
