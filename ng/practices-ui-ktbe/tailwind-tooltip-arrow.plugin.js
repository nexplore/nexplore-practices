// Kept for applications that load the plugin by file path, e.g.
// `require('./node_modules/@nexplore/practices-ui-ktbe/tailwind-tooltip-arrow.plugin.js')`.
// Prefer `require('@nexplore/practices-ui-ktbe/tailwind-tooltip-arrow.plugin.cjs')`.
// Like tailwind.config.js, this file is an ES module (the package is `"type": "module"`): the `module.exports` export
// makes `require()` return the plugin itself instead of the module namespace.
import plugin from './tailwind-tooltip-arrow.plugin.cjs';

export default plugin;
export { plugin as 'module.exports' };
