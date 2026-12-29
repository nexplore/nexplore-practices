import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';

const app = fileURLToPath(new URL('../src/app/', import.meta.url));
const destination = join(app, 'agent/generated');
const check = process.argv.includes('--check');
const tools = [];
const slash = (path) => path.split(sep).join('/');
const fields = (object) => {
    if (!ts.isObjectLiteralExpression(object)) throw new Error('Expected an object literal');
    return Object.fromEntries(
        object.properties.map((property) => {
            if (ts.isMethodDeclaration(property)) return [property.name.getText(), property];
            if (!ts.isPropertyAssignment(property) || ts.isComputedPropertyName(property.name))
                throw new Error('Tool properties must have static names');
            return [property.name.text, property.initializer];
        })
    );
};

function literal(node) {
    if (!node) return undefined;
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
    if (ts.isObjectLiteralExpression(node))
        return Object.fromEntries(Object.entries(fields(node)).map(([key, value]) => [key, literal(value)]));
    throw new Error('Expected literal tool metadata');
}

// Interpret a small, closed set of schema constructors. Discovery never imports or executes a feature module.
function schema(node, constants, depth = 0) {
    if (!node || depth > 40) throw new Error('Invalid input schema');
    const parse = (child) => schema(child, constants, depth + 1);
    if (ts.isIdentifier(node)) return parse(constants.get(node.text));
    if (ts.isObjectLiteralExpression(node))
        return Object.fromEntries(Object.entries(fields(node)).map(([key, value]) => [key, parse(value)]));
    if (!ts.isCallExpression(node)) return literal(node);
    if (!ts.isPropertyAccessExpression(node.expression)) throw new Error('Expected a schema method');
    const { expression: owner, name } = node.expression;
    const constructor = ts.isIdentifier(owner) && owner.text === 'z';
    const allowed = constructor
        ? ['strictObject', 'object', 'string', 'number', 'boolean', 'enum', 'array', 'literal']
        : ['min', 'max', 'optional', 'default', 'describe', 'int', 'positive', 'nullable'];
    if (!allowed.includes(name.text)) throw new Error('Unsupported schema method ' + name.text);
    const receiver = constructor ? z : parse(owner);
    return receiver[name.text](...node.arguments.map(parse));
}

for (const path of globSync('**/*.ts', { cwd: app }).sort()) {
    if (/\.(spec|stories)\.ts$|(^|[\\/])generated[\\/]/.test(path)) continue;
    const file = join(app, path);
    const source = readFileSync(file, 'utf8');
    if (!source.includes('defineAppTool')) continue;
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const constants = new Map();
    for (const statement of tree.statements) {
        if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue;
        for (const declaration of statement.declarationList.declarations)
            if (ts.isIdentifier(declaration.name)) constants.set(declaration.name.text, declaration.initializer);
    }
    function visit(call) {
        if (!ts.isCallExpression(call) || call.expression.getText() !== 'defineAppTool')
            return ts.forEachChild(call, visit);
        const declaration = call.parent;
        if (
            !ts.isVariableDeclaration(declaration) ||
            !ts.isIdentifier(declaration.name) ||
            !declaration.parent.parent.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ||
            !constants.has(declaration.name.text)
        )
            throw new Error('Expected a named const export in ' + path);
        const properties = fields(call.arguments[0]);
        const meta = Object.fromEntries(
            ['name', 'title', 'description', 'group', 'shortcut', 'annotations', 'surfaces', 'view']
                .filter((key) => properties[key])
                .map((key) => [key, literal(properties[key])])
        );
        const { name, view, annotations } = meta;
        if (
            !/^[\w-][\w.-]{0,119}$/.test(name) ||
            name.endsWith('.commit') ||
            !meta.description ||
            !properties.run ||
            tools.some((tool) => tool.manifest.name === name)
        )
            throw new Error('Invalid or duplicate tool ' + name);
        const write =
            annotations?.readOnlyHint !== true || annotations?.consequentialHint || annotations?.destructiveHint;
        if (
            write
                ? !view || !properties.commit || !annotations?.consequentialHint || annotations?.readOnlyHint
                : properties.commit
        )
            throw new Error('Expected separate proposal and commit for ' + name);
        let route;
        if (view) {
            const target = resolve(dirname(file), view.module);
            if (
                !target.startsWith(app) ||
                !existsSync(target + '.ts') ||
                !/^[\w./-]+$/.test(view.module) ||
                !/^\w+$/.test(view.component)
            )
                throw new Error('Invalid tool view for ' + name);
            route = slash(relative(destination, target));
        }
        const input = schema(properties.input, constants);
        const inputSchema = input['~standard'].jsonSchema.input({ target: 'draft-2020-12' });
        if (inputSchema.type !== 'object') throw new Error('Expected object input for ' + name);
        const outputSchema = write
            ? { $ref: 'change-set.schema.json' }
            : properties.output
              ? schema(properties.output, constants)['~standard'].jsonSchema.output({ target: 'draft-2020-12' })
              : undefined;
        const registration = {
            resourceUri: view ? 'ui://practices-ui/' + name + '.html' : undefined,
            commit: write ? { name: name + '.commit', _meta: { ui: { visibility: ['app'] } } } : undefined,
        };
        tools.push({
            manifest: { ...meta, inputSchema, outputSchema, registration },
            route,
            symbol: declaration.name.text,
            module: slash(relative(destination, file)).slice(0, -3),
        });
    }
    visit(tree);
}
tools.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name, 'en'));
if (!tools.length) throw new Error('No exported app tools found');
if (!check) mkdirSync(destination, { recursive: true });
function emit(name, text) {
    const path = join(destination, name);
    const content = text.trimEnd() + '\n';
    if (check) {
        if (!existsSync(path) || readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== content)
            throw new Error('Stale agent output: ' + name);
    } else writeFileSync(path, content);
}
const header = '// Generated by gen:agent. Edit the exported tool definitions.\n';
const imports = (items) =>
    header +
    items.map((tool) => `import { ${tool.symbol} as tool${tools.indexOf(tool)} } from '${tool.module}';`).join('\n') +
    '\n';
const browser = tools.filter(
    (tool) => !tool.manifest.surfaces || tool.manifest.surfaces.some((surface) => surface !== 'mcp')
);
const server = tools.filter((tool) => !tool.manifest.surfaces || tool.manifest.surfaces.includes('mcp'));
// The help view needs the public requirements, never a copy of the entire package manifest.
const library = new URL('../../practices-ui-tailwind/', import.meta.url);
const { name, peerDependencies, schematics } = JSON.parse(readFileSync(new URL('package.json', library), 'utf8'));
const collection = JSON.parse(readFileSync(new URL(schematics, library), 'utf8')).schematics;
const requirements = ['@angular/core', '@angular/cdk', '@angular/aria', 'tailwindcss', '@ngx-translate/core'].map(
    (name) => ({ name, range: peerDependencies[name] })
);
if (!collection['ng-add'] || !collection['add-component'] || requirements.some(({ range }) => !range))
    throw new Error('Check the library setup instructions against the package.');
emit(
    'library.ts',
    '// Generated by gen:agent from the library package and its schematics.\n' +
        'export const library = ' +
        JSON.stringify(
            { name, requirements, setup: 'ng add ' + name, example: 'ng g ' + name + ':add-component --names button' },
            null,
            4
        ) +
        ';'
);
emit('agent-manifest.json', JSON.stringify({ version: 1, tools: tools.map((tool) => tool.manifest) }, null, 4));
emit(
    'browser-tools.ts',
    imports(browser) +
        `export const browserTools = [${browser.map((tool) => 'tool' + tools.indexOf(tool)).join(', ')}] as const;\n`
);
emit(
    'server-tools.ts',
    imports(server) +
        `import type { PuiAppTool } from '@nexplore/practices-ui-tailwind/agent';
export function registerTools(register: (tool: PuiAppTool, options: { resourceUri?: string; commit?: {name:string; _meta:{ui:{visibility:['app']}}} }) => void) {
${server.map((tool) => `    register(tool${tools.indexOf(tool)}, ${JSON.stringify(tool.manifest.registration)});`).join('\n')}
}`
);
emit(
    'tool-routes.ts',
    header +
        `import type { Routes } from '@angular/router';
export const toolRoutes = [
${server
    .filter((tool) => tool.manifest.view)
    .map(
        (tool) =>
            `    { path: '${tool.manifest.name}', loadComponent: () => import('${tool.route}').then(m => m.${tool.manifest.view.component}) },`
    )
    .join('\n')}
] satisfies Routes;`
);
console.log((check ? 'Checked ' : 'Generated ') + tools.length + ' app tools.');
