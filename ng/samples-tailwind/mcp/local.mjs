import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const nxPackage = require.resolve('nx/package.json');
const nx = resolve(dirname(nxPackage), require(nxPackage).bin.nx);
const workspace = fileURLToPath(new URL('../../', import.meta.url));
function run(...args) {
    const result = spawnSync(process.execPath, args, {
        cwd: workspace,
        stdio: 'inherit',
        env: { ...process.env, NX_DAEMON: 'false', NX_PARALLEL: '1' },
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}

run('practices-ui-tailwind/schematics/tools/generate-registry.cjs');
run(nx, 'run', 'samples-tailwind:build:production', '--parallel=1');
run(nx, 'run', 'samples-tailwind:mcp-app-single', '--parallel=1');
const { listen } = await import('./http.mjs');
listen();
