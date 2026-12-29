/** @jest-environment node */
import { describe, expect, it } from '@jest/globals';
import * as templateParser from '@angular-eslint/template-parser';
import { Linter } from 'eslint';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const puiPlugin = require('./index.cjs');

describe('safe rendering', () => {
    const rules = { 'pui/no-unsafe-html': 'error' } as const;
    it('rejects DOM, renderer, trust and Angular template sinks', () => {
        for (const statement of [
            'box.innerHTML = text;',
            "box['outerHTML'] = text;",
            "renderer.setProperty(node, 'innerHTML', text);",
            "box.insertAdjacentHTML('afterbegin', text);",
            'sanitizer.bypassSecurityTrustHtml(html);',
            "sanitizer['bypassSecurityTrustResourceUrl'](url);",
            'const meta = {template: \'<p [innerHTML]="value"></p>\'};',
            "const host = {'[innerHTML]':'input()'};",
            "frame.setAttribute('srcdoc', text);",
        ])
            expect(lintScript(statement, rules)).toHaveLength(1);
        expect(lintTemplate('<p [innerHTML]="value"></p>', rules)).toHaveLength(1);
        expect(lintTemplate('<p>{{ value }}</p>', rules)).toEqual([]);
        expect(lintScript('node.append(document.createTextNode(value));', rules)).toEqual([]);
    });
});

describe('standalone blocks', () => {
    it('uses container metrics and excludes coupled dependencies', () => {
        const rules = { 'pui/container-layout': 'error' } as const;
        expect(
            lintScript(
                "import layout from '@angular/cdk/layout'; window.innerWidth; globalThis.matchMedia('screen');",
                rules
            )
        ).toHaveLength(3);
        expect(lintScript('new ResizeObserver(update);', rules)).toHaveLength(0);
    });
    it('requires translated text and accessible labels', () => {
        const rules = { 'pui/translated-controls': 'error' } as const;
        expect(lintTemplate('<button aria-label="Save">Save</button>', rules)).toHaveLength(2);
        expect(lintTemplate('<button [attr.aria-label]="name()">{{ name() }}</button>', rules)).toHaveLength(0);
    });
});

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
        'test.component.html'
    );
}

function lintScript(code: string, rules: Linter.RulesRecord) {
    const linter = new Linter({ configType: 'flat' });
    return linter.verify(
        code,
        [
            {
                files: ['**/*.js'],
                languageOptions: {
                    ecmaVersion: 2022,
                    sourceType: 'module',
                },
                plugins: { pui: puiPlugin },
                rules,
            },
        ],
        'test.component.js'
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
            rules
        );
        expect(messages).toHaveLength(0);
    });
});

describe('pui/no-legacy-prefix', () => {
    const rules: Linter.RulesRecord = { 'pui/no-legacy-prefix': 'error' };

    it('reports PUIBE_ identifiers and PUIBE/ or puibe- strings in scripts', () => {
        const idMessages = lintScript(`export const PUIBE_MODAL_CONFIG = {};`, rules);
        expect(idMessages).toHaveLength(1);
        expect(idMessages[0].ruleId).toBe('pui/no-legacy-prefix');

        const titleMessages = lintScript(`export const meta = { title: 'PUIBE/card' };`, rules);
        expect(titleMessages).toHaveLength(1);
        expect(titleMessages[0].ruleId).toBe('pui/no-legacy-prefix');

        const classMessages = lintScript(`export const cls = 'puibe-card';`, rules);
        expect(classMessages).toHaveLength(1);
        expect(classMessages[0].ruleId).toBe('pui/no-legacy-prefix');
    });

    it('reports puibe-* elements and attributes in Angular templates', () => {
        const messages = lintTemplate(`<div class="puibe-header">Hi</div>`, rules);
        expect(messages).toHaveLength(1);
        expect(messages[0].ruleId).toBe('pui/no-legacy-prefix');
    });

    it('allows generic PUI_ / pui- / PUI/ identifiers and strings', () => {
        const scriptMessages = lintScript(
            `export const PUI_MODAL_CONFIG = { title: 'PUI/card', cls: 'pui-card' };`,
            rules
        );
        expect(scriptMessages).toHaveLength(0);

        const templateMessages = lintTemplate(`<pui-card class="pui-card__body">Hi</pui-card>`, rules);
        expect(templateMessages).toHaveLength(0);
    });
});

describe('portable app tool definitions', () => {
    const rules = { 'pui/define-app-tool-static': 'error', 'pui/app-tool-portable': 'error' } as const;
    const valid = "export const list = defineAppTool({name:'list', description:'List', input, read})";
    const view = "view: () => import('./list-view').then(m => m.ListView)";
    it('allows named literal exports with a portable handler', () => {
        expect(lintScript(valid, rules)).toHaveLength(0);
        expect(
            lintScript(valid.replace('read}', 'read(input, ctx){return lookup(input, ctx.signal)}}'), rules)
        ).toHaveLength(0);
        expect(lintScript(valid.replace('read}', `propose, commit, ${view}}`), rules)).toHaveLength(0);
    });
    it('requires explicit read or review operations and a schema for each read view', () => {
        for (const operation of [
            'run',
            'read, annotations: {readOnlyHint: true}',
            'read, annotations: {destructiveHint: true}',
            'read, commit',
            'read, propose',
            'propose, commit',
            `propose, ${view}`,
            `read, ${view}`,
            `propose, commit, output, ${view}`,
        ])
            expect(lintScript(valid.replace('read}', operation + '}'), rules)).toHaveLength(1);
    });
    it('requires a lazy import with a static path and a direct export reference', () => {
        const check = (loader: string) => lintScript(valid.replace('input,', `input, output, view: ${loader},`), rules);
        expect(check("() => import('./list-view').then(m => m.ListView)")).toHaveLength(0);
        for (const invalid of [
            "{ module: './list-view', component: 'ListView' }",
            'ListView',
            '() => import(path).then(m => m.ListView)',
            "() => import('./list-view').then(m => m['ListView'])",
            "() => import('./list-view').then(m => other.ListView)",
            "() => import('./list-view').then(m => run(m))",
        ])
            expect(check(invalid)).toHaveLength(1);
    });
    it('rejects computed and incomplete metadata, spread and local definitions', () => {
        for (const invalid of [
            valid.replace("'list'", 'name'),
            valid.replace('input,', '...data,'),
            valid.replace('export ', ''),
            'defineAppTool(config)',
            valid.replace('input,', 'input, annotations:{openWorldHint: open},'),
        ])
            expect(lintScript(invalid, rules)).toHaveLength(1);
    });
    it('rejects DI aliases, browser globals and server-only dependencies, including in helpers', () => {
        const code =
            "import {inject as get} from '@angular/core'; const read=()=>get(Token) + document.title; " + valid;
        expect(lintScript(code, rules).map((message) => message.ruleId)).toEqual(
            Array(3).fill('pui/app-tool-portable')
        );
        expect(lintScript("import fs from 'node:fs'; " + valid, rules)).toHaveLength(1);
    });
});
