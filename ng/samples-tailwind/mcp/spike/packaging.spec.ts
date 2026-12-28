/** @jest-environment node */
import { expect, it } from '@jest/globals';
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';

const fromExample = createRequire(__filename);

it.each([
    '@modelcontextprotocol/ext-apps',
    '@modelcontextprotocol/ext-apps/server',
    '@modelcontextprotocol/server',
    'esbuild',
    'zod',
])('resolves the example entry point %s from a workspace install', (entry) => {
    expect(statSync(fromExample.resolve(entry)).isFile()).toBe(true);
});
