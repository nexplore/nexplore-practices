import { describe, expect, it } from '@jest/globals';
import * as crypto from 'crypto';
import { contentHash, isSameContent, matchesRecordedHash } from './hash-db';

describe('isSameContent', () => {
    it('ignores what Prettier changes', () => {
        const library = `export const a = { b: "x", c: [1, 2,] };\nfunction f(x) { return (x) }\ntype T =\n  | 'a'\n  | 'b';`;
        const formatted = `export const a = {\n    b: 'x',\n    c: [1, 2],\n};\nfunction f(x) {\n    return x;\n}\ntype T = 'a' | 'b';\n`;
        expect(isSameContent(formatted, library)).toBe(true);
    });

    it('ignores re-indented markup and interpolation spacing', () => {
        expect(
            isSameContent(
                '<div class="a b"><span>{{x}}</span></div>',
                '<div class="a b">\n    <span>{{ x }}</span>\n</div>\n'
            )
        ).toBe(true);
    });

    it('detects a change of the spacing between class names', () => {
        expect(isSameContent('<div class="a b"></div>', '<div class="ab"></div>')).toBe(false);
    });

    it('keeps structural directives and multiplication when a formatter wraps an expression', () => {
        const single = '<ng-container *ngTemplateOutlet="item" />';
        const wrapped = '<ng-container\n    *ngTemplateOutlet="item"\n/>';
        expect(isSameContent(single, wrapped)).toBe(true);
        expect(matchesRecordedHash(wrapped, contentHash(single))).toBe(true);
        expect(isSameContent(wrapped, single.replace('*', ''))).toBe(false);
        expect(isSameContent('total = x * y', 'total = x\n * y')).toBe(true);
    });

    it('detects a change of a comment', () => {
        expect(isSameContent('// keeps the focus\nconst a = 1;', '// moves the focus\nconst a = 1;')).toBe(false);
        expect(isSameContent('<!-- header -->\n<p></p>', '<!-- footer -->\n<p></p>')).toBe(false);
    });
});

describe('matchesRecordedHash', () => {
    it('matches the current hash', () => {
        expect(matchesRecordedHash('const a = 1;', contentHash('const a   =  1;'))).toBe(true);
    });

    it('matches hashes recorded by earlier versions (whitespace and comments ignored)', () => {
        const legacy = crypto.createHash('sha256').update("consta='x'").digest('hex');
        expect(matchesRecordedHash('// note\nconst a = "x";', legacy)).toBe(true);
    });
});
