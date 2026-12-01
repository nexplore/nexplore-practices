// Kept for applications that load the preset by file path, e.g.
// `require('./node_modules/@nexplore/practices-ui-ktbe/tailwind.config.js')` or `@config` with that path.
// Prefer `require('@nexplore/practices-ui-ktbe/tailwind.config.js')`, which resolves to tailwind.config.cjs.
// The package is `"type": "module"`, so this file is an ES module: it works with `import`, with jiti (Tailwind) and with
// `require()` (Node >= 20.19 loads ES modules synchronously; the `module.exports` export makes `require()` return the
// config itself instead of the module namespace).
import config from './tailwind.config.cjs';

export default config;
export { config as 'module.exports' };
