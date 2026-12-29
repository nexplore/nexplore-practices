import { computed, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import type { PuiActionOrigin } from '@nexplore/practices-ui-tailwind';

export const colorModes = ['System', 'Light', 'Dark'] as const;
type ColorMode = (typeof colorModes)[number];

function preference<Value extends string>(key: string, options: readonly Value[]) {
    try {
        const saved = localStorage.getItem(key);
        return options.find((option) => option === saved) ?? options[0];
    } catch {
        return options[0];
    }
}

@Injectable({ providedIn: 'root' })
export class Appearance {
    readonly themes = ['Nexplore', 'Classic', 'KTBE'] as const;
    readonly modes = colorModes;
    readonly theme = signal(preference('guide-theme', this.themes));
    private readonly selected = signal<{ mode: ColorMode; origin: PuiActionOrigin }>({
        mode: preference('guide-color-mode', this.modes),
        origin: 'user',
    });
    readonly mode = computed(() => this.selected().mode);
    readonly modeOrigin = computed(() => this.selected().origin);

    setMode(mode: ColorMode, origin: PuiActionOrigin = 'user') {
        this.selected.set({ mode, origin });
    }

    constructor() {
        const document = inject(DOCUMENT);
        const system = window.matchMedia('(prefers-color-scheme: dark)');
        const dark = signal(system.matches);
        system.addEventListener('change', (event) => dark.set(event.matches));
        const sheets = this.themes
            .filter((name) => name !== 'Classic')
            .map((name) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = `${name.toLowerCase()}.css`;
                link.media = 'not all';
                document.head.append(link);
                return { name, link };
            });
        effect(() => {
            const theme = this.theme();
            const mode = this.mode();
            const scheme = mode === 'Dark' || (mode === 'System' && dark()) ? 'dark' : 'light';
            document.documentElement.dataset.theme = scheme;
            document.documentElement.style.colorScheme = scheme;
            for (const sheet of sheets) sheet.link.media = sheet.name === theme ? 'all' : 'not all';
            try {
                localStorage.setItem('guide-theme', theme);
                localStorage.setItem('guide-color-mode', mode);
            } catch {
                return;
            }
        });
    }
}
