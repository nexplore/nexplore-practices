import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import stylelint from 'stylelint';
import { resolve } from 'node:path';

test('the packaged source entry accepts Tailwind sources and rejects selectors', async () => {
    const { results } = await stylelint.lint({
        codeFilename: resolve('src/sources.css'),
        configFile: resolve('stylelint.config.cjs'),
        code: "@source './fesm2022/*.mjs';\n.pui-button { display: block; }",
    });
    assert.deepEqual(
        results[0].warnings.map((item) => [item.rule, item.line]),
        [['pui/no-component-styles-in-entry', 2]]
    );
});

test('shell layouts use containers and allow motion preferences', async () => {
    const { results } = await stylelint.lint({
        codeFilename: resolve('src/lib/workspace-shell/workspace-shell.css'),
        configFile: resolve('stylelint.config.cjs'),
        code: `@layer components {
            @media (width < 40rem) { .pui-pane { display: block } }
            .pui-pane { @apply md:flex }
            @container (width < 40rem) { .pui-pane { display: grid } }
            @media (prefers-reduced-motion: reduce) { .pui-pane { transition: none } }
        }`,
    });
    assert.deepEqual(
        results[0].warnings.map((item) => [item.rule, item.line]),
        [
            ['pui/container-layout', 2],
            ['pui/container-layout', 3],
        ]
    );
});
