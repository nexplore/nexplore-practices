import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/** Source files of the components (stories and specs included, they are copied to Storybook as well). */
function sourceFiles(dir: string = __dirname): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(file);
        return /\.(ts|html)$/.test(entry.name) && entry.name !== 'library-conventions.spec.ts' ? [file] : [];
    });
}

/** Runtime library component files (excludes specs and Storybook stories). */
function runtimeComponentFiles(): string[] {
    return sourceFiles().filter(
        (file) => !/\.(spec|stories)\./.test(file) && !file.endsWith('.stories.with-entrance-animation.ts'),
    );
}

const stripComments = (content: string) => content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');

const relative = (file: string) => path.relative(__dirname, file).replace(/\\/g, '/');

describe('library conventions', () => {
    it('uses no opacity utilities of Tailwind CSS 3 (Tailwind 4 uses the color/opacity syntax)', () => {
        const offending = sourceFiles().filter((file) =>
            /\b(bg|text|border|divide|placeholder|ring)-opacity-\d+/.test(fs.readFileSync(file, 'utf8')),
        );
        expect(offending.map(relative)).toEqual([]);
    });

    it('does not use the deprecated @angular/animations package (animate.enter / animate.leave instead)', () => {
        const offending = sourceFiles().filter((file) => {
            const content = fs.readFileSync(file, 'utf8');
            return content.includes('@angular/animations') || content.includes('platform-browser/animations');
        });
        expect(offending.map(relative)).toEqual([]);
    });

    it('keeps util independent of the components, so copying a component does not drag in others', () => {
        const offending = sourceFiles(path.join(__dirname, 'util')).filter((file) =>
            /from '\.\.\/(?!util\/)[\w-]+\//.test(fs.readFileSync(file, 'utf8')),
        );
        expect(offending.map(relative)).toEqual([]);
    });

    it('sets OnPush change detection on every component', () => {
        const offending = sourceFiles()
            .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
            .filter((file) => {
                const content = fs.readFileSync(file, 'utf8');
                const components = content.split('@Component({').length - 1;
                const onPush = content.split('changeDetection: ChangeDetectionStrategy.OnPush').length - 1;
                return components !== onPush;
            });
        expect(offending.map(relative)).toEqual([]);
    });

    it('uses host metadata instead of @HostBinding / @HostListener', () => {
        const offending = sourceFiles().filter((file) =>
            /@Host(Binding|Listener)\(/.test(fs.readFileSync(file, 'utf8')),
        );
        expect(offending.map(relative)).toEqual([]);
    });

    it('uses semantic/component tokens instead of raw colors in library components', () => {
        const rawColorUtility =
            /\b(?:bg|text|border|border-[trblxy]|fill|stroke|outline|ring|decoration|placeholder|divide|shadow)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?![\w-])/;
        const rawColorLiteral = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)|hsla?\([^)]+\)/;

        const offending = runtimeComponentFiles().flatMap((file) => {
            const content = stripComments(fs.readFileSync(file, 'utf8'));
            const match = content.match(rawColorUtility) ?? content.match(rawColorLiteral);
            return match ? [`${relative(file)}: ${match[0]}`] : [];
        });

        expect(offending).toEqual([]);
    });

    it('does not reference primitive tokens directly in library components', () => {
        const offending = runtimeComponentFiles().filter((file) =>
            /--primitive-[\w-]+/.test(stripComments(fs.readFileSync(file, 'utf8'))),
        );
        expect(offending.map(relative)).toEqual([]);
    });

    it('avoids arbitrary Tailwind bracket values in library components', () => {
        const arbitraryUtility =
            /(?:^|[\s'"`])!?-?(?:(?:[a-z0-9-]+:)*)(?:m[trblxy]?|p[trblxy]?|w|min-w|max-w|h|min-h|max-h|top|right|bottom|left|inset|gap|gap-[xy]|z|bg|text|border|fill|stroke|outline|ring|shadow|rounded|duration|ease|translate-[xy]|grid-cols|grid-rows)-\[[^\]]+\]/;

        const offending = runtimeComponentFiles().flatMap((file) => {
            const content = stripComments(fs.readFileSync(file, 'utf8'));
            const match = content.match(arbitraryUtility);
            return match ? [`${relative(file)}: ${match[0].trim()}`] : [];
        });

        expect(offending).toEqual([]);
    });
});
