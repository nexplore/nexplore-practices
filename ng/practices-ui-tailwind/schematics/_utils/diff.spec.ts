import { describe, expect, it } from '@jest/globals';
import { unifiedDiff } from './diff';

describe('unifiedDiff', () => {
    const library = ['class A {', '    a = 1;', '    b = 2;', '    c = 3;', '}', ''].join('\n');

    it('shows changed lines with context like git diff', () => {
        const yours = library.replace('b = 2', 'b = 20');

        expect(unifiedDiff('yours', 'library', yours, library)).toBe(
            [
                '--- yours',
                '+++ library',
                '@@ -1,5 +1,5 @@',
                ' class A {',
                '     a = 1;',
                '-    b = 20;',
                '+    b = 2;',
                '     c = 3;',
                ' }',
            ].join('\n'),
        );
    });

    it('ignores lines that were only re-indented by the formatter of the app', () => {
        const yours = library.replace(/^ {4}/gm, '  ').replace('c = 3', 'c = 30');

        const diff = unifiedDiff('yours', 'library', yours, library);

        expect(diff.split('\n').filter((line) => /^[-+][^-+]/.test(line))).toEqual(['-  c = 30;', '+    c = 3;']);
    });

    it('is empty when nothing but whitespace and line endings differ', () => {
        expect(unifiedDiff('yours', 'library', library.replace(/\n/g, '\r\n').replace(/^ {4}/gm, '\t'), library)).toBe(
            '',
        );
    });
});
