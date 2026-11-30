import { posix } from 'path';
import { Application } from './project';

export function findGlobalStylesEntry(app: Application): string | undefined {
    const style = app.build?.options?.styles?.[0];
    const file = typeof style === 'string' ? style : style?.input;
    return file ? '/' + file.replace(/^\//, '') : undefined;
}

export function rewriteGlobalStylesReference(content: string, filePath: string, globalStylesPath?: string): string {
    if (!globalStylesPath || !/\.(css|ts)$/.test(filePath)) return content;
    const relative = posix.relative(posix.dirname(filePath), globalStylesPath);
    const specifier = relative.startsWith('.') ? relative : './' + relative;
    return content.replace(/@reference\s+(["'])(?:[^"']*?)styles\.css\1;?/g, (_match, quote) => {
        return '@reference ' + quote + specifier + quote + ';';
    });
}

