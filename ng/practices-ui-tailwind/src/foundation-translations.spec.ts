import { describe, expect, it } from '@jest/globals';
import { firstValueFrom } from 'rxjs';
import * as fs from 'fs';
import * as path from 'path';
import { PRACTICES_TAILWIND_TRANSLATIONS, PracticesTailwindTranslateLoader } from './foundation-translations';

function usedLabelKeys(dir: string): Set<string> {
    const keys = new Set<string>();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            usedLabelKeys(file).forEach((k) => keys.add(k));
        } else if (/\.(ts|html)$/.test(entry.name) && !/\.(spec|stories)\.ts$/.test(entry.name)) {
            for (const match of fs.readFileSync(file, 'utf8').matchAll(/Practices\.(Labels_\w+)/g)) keys.add(match[1]);
        }
    }
    return keys;
}

describe('default translations', () => {
    it.each(['en', 'de'] as const)('%s translates every label the components use', (lang) => {
        const translated = PRACTICES_TAILWIND_TRANSLATIONS[lang].Practices;
        const missing = [...usedLabelKeys(path.join(__dirname, 'lib'))].filter((key) => !translated[key]);
        expect(missing).toEqual([]);
    });

    it('English and German have the same keys', () => {
        expect(Object.keys(PRACTICES_TAILWIND_TRANSLATIONS.de.Practices).sort()).toEqual(
            Object.keys(PRACTICES_TAILWIND_TRANSLATIONS.en.Practices).sort(),
        );
    });

    it('the loader serves the language and falls back to English', async () => {
        const loader = new PracticesTailwindTranslateLoader();
        expect(await firstValueFrom(loader.getTranslation('de'))).toBe(PRACTICES_TAILWIND_TRANSLATIONS.de);
        expect(await firstValueFrom(loader.getTranslation('fr'))).toBe(PRACTICES_TAILWIND_TRANSLATIONS.en);
    });
});
