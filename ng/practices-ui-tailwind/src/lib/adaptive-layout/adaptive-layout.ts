import { InputModalityDetector } from '@angular/cdk/a11y';
import { afterNextRender, computed, DestroyRef, inject, Injectable, signal, Signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

export type PuiInteraction = 'touch' | 'mouse' | 'keyboard';
export type PuiAdaptivePattern<T> = { compact: T; touch: T; wide: T };

@Injectable({ providedIn: 'root' })
export class PuiAdaptiveLayout {
    private readonly _detector = inject(InputModalityDetector);
    private readonly _modality = toSignal(this._detector.modalityChanged, {
        initialValue: this._detector.mostRecentModality,
    });
    private readonly _coarse = media('(pointer: coarse)');
    readonly compact = media('(width < 37.5rem)');
    readonly wide = media('(width >= 56.25rem)');
    readonly interaction = computed<PuiInteraction>(() => this._modality() ?? (this._coarse() ? 'touch' : 'mouse'));

    interactionWhileOpen(open: Signal<boolean>) {
        return computed(() => (open() ? untracked(this.interaction) : this.interaction()));
    }

    choose<T>(patterns: PuiAdaptivePattern<T>, interaction = this.interaction()): T {
        if (this.compact()) return patterns.compact;
        return !this.wide() && interaction === 'touch' ? patterns.touch : patterns.wide;
    }
}

function media(query: string) {
    const matches = signal(false);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
        const mediaList = window.matchMedia?.(query);
        if (!mediaList) return;
        const update = () => matches.set(mediaList.matches);
        update();
        mediaList.addEventListener('change', update);
        destroy.onDestroy(() => mediaList.removeEventListener('change', update));
    });
    return matches.asReadonly();
}
