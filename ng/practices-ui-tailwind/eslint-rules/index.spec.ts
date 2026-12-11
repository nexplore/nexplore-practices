/** @jest-environment node */
import { describe, expect, it } from '@jest/globals';
import * as templateParser from '@angular-eslint/template-parser';
import { Linter } from 'eslint';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const puiPlugin = require('./index.cjs');

function lintTemplate(code: string, rules: Linter.RulesRecord) {
    const linter = new Linter({ configType: 'flat' });
    return linter.verify(
        code,
        [
            {
                files: ['**/*.html'],
                languageOptions: {
                    parser: templateParser as unknown as Linter.Parser,
                },
                plugins: { pui: puiPlugin },
                rules,
            },
        ],
        'test.component.html',
    );
}

describe('pui/no-host-class-binding-override (angular-eslint 22 template parser)', () => {
    const rules: Linter.RulesRecord = { 'pui/no-host-class-binding-override': 'error' };

    it('reports [class] binding on a pui-* component element', () => {
        const messages = lintTemplate(`<pui-card [class]="cardClass()">Hello</pui-card>`, rules);
        expect(messages).toHaveLength(1);
        expect(messages[0].ruleId).toBe('pui/no-host-class-binding-override');
    });

    it('reports [class] binding on an element carrying a pui* attribute directive', () => {
        const messages = lintTemplate(`<div puiContainer [class]="containerClass()">Hello</div>`, rules);
        expect(messages).toHaveLength(1);
        expect(messages[0].ruleId).toBe('pui/no-host-class-binding-override');
    });

    it('reports [class] binding on an element carrying a [pui*] input directive', () => {
        const messages = lintTemplate(`<div [puiSticky]="true" [class]="stickyClass()">Hello</div>`, rules);
        expect(messages).toHaveLength(1);
        expect(messages[0].ruleId).toBe('pui/no-host-class-binding-override');
    });

    it('reports interpolated class="{{ ... }}" on a pui-* component element', () => {
        const messages = lintTemplate(`<pui-side-navigation-pane class="{{ active() ? '' : 'hidden' }}" />`, rules);
        expect(messages).toHaveLength(1);
        expect(messages[0].ruleId).toBe('pui/no-host-class-binding-override');
    });

    it('allows static class and [class.x] on pui-* elements and [class] on plain HTML elements', () => {
        const messages = lintTemplate(
            `<pui-card class="px-6" [class.opacity-50]="muted()">Hello</pui-card>
             <div [class]="plainClass()">Plain</div>`,
            rules,
        );
        expect(messages).toHaveLength(0);
    });
});
