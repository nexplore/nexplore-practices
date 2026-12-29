import { readFileSync } from 'node:fs';
import { parseTemplate, TmplAstSwitchBlock, TmplAstElement } from '@angular/compiler';
import { format } from 'prettier';
import ts from 'typescript';

async function formatExample(body) {
    return (
        await format(body, {
            parser: 'angular',
            tabWidth: 2,
            printWidth: 64,
            htmlWhitespaceSensitivity: 'ignore',
            singleQuote: true,
        })
    ).trim();
}

function formElement(nodes) {
    for (const node of nodes) {
        if (node instanceof TmplAstElement && node.name === 'form') return node;
        const nested = formElement(node.children ?? node.branches ?? []);
        if (nested) return nested;
    }
}

// Documentation only. A demo's route case is the displayed example. Nothing in a template registers a tool.
export async function guideExamples() {
    const examples = {};
    // The two standalone forms live outside the shared demo switches. Only read their static markup.
    for (const name of ['form-elements', 'form-with-hide-invalid']) {
        const filename = name + '.component.html';
        const path = new URL('../src/app/practices-ui-tailwind-samples/' + name + '/' + filename, import.meta.url);
        const { nodes, errors } = parseTemplate(readFileSync(path, 'utf8'), filename);
        const form = formElement(nodes);
        if (errors?.length || !form) throw new Error('Could not read the form for ' + name);
        examples['/' + name] = await formatExample(form.sourceSpan.toString());
    }
    for (const group of ['controls', 'layout', 'navigation', 'desktop', 'mobile']) {
        const filename = group + '-demo.ts';
        const text = readFileSync(new URL('../src/app/guide/' + filename, import.meta.url), 'utf8');
        const source = ts.createSourceFile(filename, text, ts.ScriptTarget.Latest, true);
        function template(node) {
            if (
                ts.isPropertyAssignment(node) &&
                node.name.getText() === 'template' &&
                ts.isNoSubstitutionTemplateLiteral(node.initializer)
            )
                return node.initializer.text;
            return ts.forEachChild(node, template);
        }
        const value = template(source);
        if (!value) throw new Error('Expected a literal guide template in ' + filename);
        const { nodes, errors } = parseTemplate(value, filename, { preserveWhitespaces: true });
        const pages = nodes.find((node) => node instanceof TmplAstSwitchBlock && node.expression.source === 'path');
        if (errors?.length || !pages) throw new Error('Could not read guide examples in ' + filename);
        for (const { cases, children } of pages.groups) {
            const body = children.map((child) => child.sourceSpan.toString()).join('');
            if (!/\bpui[-A-Z]/.test(body)) continue;
            const snippet = await formatExample(body);
            for (const item of cases) {
                const route = item.expression?.ast.value;
                if (typeof route !== 'string' || !/^[a-z0-9-]+$/.test(route)) continue;
                if (Object.hasOwn(examples, '/' + route)) throw new Error('Duplicate guide example for ' + route);
                examples['/' + route] = snippet;
            }
        }
    }
    return examples;
}
