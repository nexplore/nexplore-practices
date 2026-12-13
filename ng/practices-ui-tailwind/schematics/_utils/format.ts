import * as path from 'path';

type Prettier = {
    format(source: string, options: Record<string, unknown>): Promise<string> | string;
    resolveConfig(file: string): Promise<Record<string, unknown> | null>;
};

let prettier: Prettier | null | undefined;

function loadPrettier(): Prettier | null {
    if (prettier === undefined) {
        try {
            // The Prettier of the app, the one the Angular CLI formats the copied files with
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            prettier = require(require.resolve('prettier', { paths: [process.cwd()] })) as Prettier;
        } catch {
            prettier = null;
        }
    }
    return prettier;
}

/**
 * Formats `content` like the app formats its copy at `appFile` (path in the schematic tree). Returns the content
 * unchanged if the app has no Prettier or it fails.
 */
export async function formatLikeApp(content: string, appFile: string): Promise<string> {
    const p = loadPrettier();
    if (!p) return content;
    const filepath = path.join(process.cwd(), appFile.replace(/^\//, ''));
    try {
        const config = (await p.resolveConfig(filepath)) ?? {};
        return await p.format(content, { ...config, filepath });
    } catch {
        return content;
    }
}

/** Only for tests. */
export function setPrettierForTesting(instance: Prettier | null | undefined) {
    prettier = instance;
}
