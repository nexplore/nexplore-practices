const nx = require('@nx/eslint-plugin');
const baseConfig = require('../eslint.config.js');
const puiPlugin = require('./eslint-rules/index.cjs');

/**
 * Explicit allowlist of runtime library files permitted to import RxJS.
 * Every entry performs genuine async stream orchestration or bridges Observable-based framework/CDK/library APIs.
 */
const RXJS_ALLOWLIST = [
    // Observe failed HttpInterceptorFn responses without changing the request stream.
    'src/lib/feedback/http.ts',
    // Combines router NavigationEnd events with async route title Observables via combineLatest + switchMap
    'src/lib/breadcrumb/breadcrumb.component.ts',
    // Debounces server search queries and bridges SelectViewSource Observable streams via switchMap + timer
    'src/lib/combobox/combobox.component.ts',
    // Tracks dynamic host focus/blur DOM events via switchMap + fromEvent across changing field elements
    'src/lib/form-field/form-field.component.ts',
    // Maps BreakpointObserver media-query Observable to signal
    'portal/src/lib/header/header.component.ts',
    // Merges DialogRef closed/backdropClick Observables and awaits result via firstValueFrom
    'src/lib/popup/action-dialog.service.ts',
    // Cancels CDK overlay backdropClick subscription via takeUntil(closed)
    'src/lib/popup/flyout.service.ts',
    // Debounces resize/navigation streams in shell layout coordination
    'portal/src/lib/shell/shell.component.ts',
    // Combines router NavigationEnd and BreakpointObserver streams via combineLatest + switchMap
    'portal/src/lib/side-navigation/side-navigation.component.ts',
    // Debounces and delays status-hub busy/error transitions via debounceTime + switchMap + delay
    'status/src/lib/status-hub/status-hub.component.ts',
    // Bridges TableViewSource streams (pageData$, busy$, page$, columnsArray$) into the table core via switchMap and
    // fetches further pages for infinite scrolling (prefetchNextPage)
    'src/lib/table/data-source/table-view-source.directive.ts',
    // Optional ngx-translate bridge implements TranslateLoader (Observable) and merges TranslateService event streams
    'translate/src/index.ts',
];

const CORE_RESTRICTED_IMPORTS = [
    {
        name: '@angular/forms',
        importNames: [
            'ControlValueAccessor',
            'NG_VALUE_ACCESSOR',
            'NgControl',
            'FormControl',
            'FormGroup',
            'FormArray',
            'FormBuilder',
            'ReactiveFormsModule',
            'FormsModule',
        ],
        message:
            'practices-ui-tailwind uses Signal Forms (@angular/forms/signals) only. Do not use legacy Angular Forms APIs.',
    },
    {
        name: '@angular/core',
        importNames: [
            'NgModule',
            'Input',
            'Output',
            'ViewChild',
            'ViewChildren',
            'ContentChild',
            'ContentChildren',
            'HostBinding',
            'HostListener',
        ],
        message:
            'Use standalone components, signal inputs/outputs/queries, and host metadata instead of legacy Angular decorators.',
    },
    {
        name: '@angular/animations',
        message: 'Deprecated @angular/animations is forbidden. Use CSS animations / animate.enter / animate.leave.',
    },
    {
        name: '@angular/platform-browser/animations',
        message: 'Deprecated @angular/platform-browser/animations is forbidden.',
    },
];

const NO_NGX_TRANSLATE_IMPORT = {
    name: '@ngx-translate/core',
    message:
        'Core and portal components use PUI_LABELS / PuiLabelPipe instead of @ngx-translate/core. Only @nexplore/practices-ui-tailwind/translate may import it.',
};

const COMMON_RESTRICTED_IMPORTS = [...CORE_RESTRICTED_IMPORTS, NO_NGX_TRANSLATE_IMPORT];

const RXJS_RESTRICTED_IMPORTS = [
    {
        name: 'rxjs',
        message:
            'Use signals instead of RxJS unless real async stream orchestration is required (add to RXJS_ALLOWLIST with a one-line reason).',
    },
    {
        name: 'rxjs/operators',
        message:
            'Use signals instead of RxJS unless real async stream orchestration is required (add to RXJS_ALLOWLIST with a one-line reason).',
    },
];

module.exports = [
    {
        files: [
            'src/lib/{*-shell,shell-core,navigation-core,nav-*,sidebar,sheet,menubar,toc,toaster,bottom-nav,action-bar,gestures,virtual-list,pane*,shortcuts,command-palette,desktop-menu,toolbar,range-select,inline-edit,notification-center}/**/*.ts',
        ],
        ignores: ['**/*.stories.ts', '**/*.spec.ts'],
        plugins: { pui: puiPlugin },
        rules: { 'pui/container-layout': 'error' },
    },
    {
        files: [
            'src/lib/{*-shell,shell-core,navigation-core,nav-*,sidebar,sheet,menubar,toc,toaster,bottom-nav,action-bar,gestures,virtual-list,pane*,shortcuts,command-palette,desktop-menu,toolbar,range-select,inline-edit,notification-center}/**/*.html',
        ],
        plugins: { pui: puiPlugin },
        rules: { 'pui/translated-controls': 'error' },
    },
    ...nx.configs['flat/angular'],
    ...nx.configs['flat/angular-template'],
    ...baseConfig,
    {
        files: ['**/*.ts'],
        plugins: { pui: puiPlugin },
        rules: {
            'pui/no-unsafe-html': 'error',
            'pui/app-tool-portable': 'error',
            'pui/define-app-tool-static': 'error',
        },
    },
    // after the base config, which configures the same rule for all projects
    {
        files: ['**/*.json'],
        rules: {
            '@nx/dependency-checks': [
                'error',
                {
                    // The schematics count: they use the devkit, ts-morph and minimatch at runtime
                    ignoredFiles: [
                        '{projectRoot}/**/*.spec.ts',
                        '{projectRoot}/eslint.config.{js,cjs,mjs}',
                        '{projectRoot}/eslint-rules/*.{js,cjs,mjs}',
                        '{projectRoot}/stylelint.config.{js,cjs,mjs}',
                        '{projectRoot}/stylelint-rules/*.{js,cjs,mjs}',
                    ],
                    // tailwindcss: the app's CSS build uses it for the shipped stylesheets, no code imports it.
                    // prettier: update-components uses the app's Prettier if there is one.
                    ignoredDependencies: ['tailwindcss', 'prettier'],
                },
            ],
        },
        languageOptions: { parser: require('jsonc-eslint-parser') },
    },
    {
        ignores: ['**/schematics/**/*.ts', 'eslint-rules/**', 'stylelint-rules/**', 'stylelint.config.cjs'],
    },
    // Core TS rules for all library TypeScript files (core, portal, translate)
    {
        files: [
            'src/**/*.ts',
            'portal/src/**/*.ts',
            'status/src/**/*.ts',
            'agent/**/*.ts',
            'mcp-app/src/**/*.ts',
            'chat-*/src/**/*.ts',
            'mcp-app-host/src/**/*.ts',
            'translate/src/**/*.ts',
        ],
        plugins: { pui: puiPlugin },
        languageOptions: {
            parserOptions: {
                project: './tsconfig.*?.json',
            },
        },
        rules: {
            '@angular-eslint/directive-selector': [
                'warn',
                {
                    type: 'attribute',
                    prefix: 'pui',
                    style: 'camelCase',
                },
            ],
            '@angular-eslint/component-selector': [
                'error',
                {
                    type: 'element',
                    prefix: 'pui',
                    style: 'kebab-case',
                },
            ],
            '@angular-eslint/prefer-on-push-component-change-detection': 'error',
            '@angular-eslint/prefer-signals': 'error',
            '@angular-eslint/prefer-output-emitter-ref': 'error',
            '@angular-eslint/prefer-standalone': 'error',
            '@angular-eslint/prefer-host-metadata-property': 'error',
            'pui/no-legacy-prefix': 'error',
            'no-restricted-imports': [
                'error',
                {
                    paths: [...COMMON_RESTRICTED_IMPORTS, ...RXJS_RESTRICTED_IMPORTS],
                },
            ],
        },
    },
    // Runtime library component/directive conventions (excludes specs and stories)
    {
        files: [
            'src/lib/**/*.ts',
            'portal/src/lib/**/*.ts',
            'status/src/lib/**/*.ts',
            'agent/**/src/**/*.ts',
            'mcp-app/src/**/*.ts',
            'chat-*/src/**/*.ts',
            'mcp-app-host/src/**/*.ts',
        ],
        ignores: ['**/*.spec.ts', '**/*.stories.ts', '**/*.stories.with-entrance-animation.ts'],
        plugins: { pui: puiPlugin },
        rules: {
            'pui/host-class-convention': ['error', { requireComponentHostClass: true }],
            'pui/no-tailwind-raw-values': 'error',
            'pui/no-inline-svg-or-icon-url': 'error',
            'no-restricted-syntax': [
                'error',
                {
                    selector: "Decorator[expression.callee.name='NgModule']",
                    message:
                        'NgModule is forbidden in practices-ui-tailwind. Use standalone components/directives only.',
                },
                {
                    selector:
                        "Decorator[expression.callee.name='Component'] Property[key.name=/^(styles|styleUrl|styleUrls)$/]",
                    message:
                        'Inline component styles/styleUrl are forbidden in practices-ui-tailwind. Put component styles inside @layer components in <component>.css so Stylelint checks them and consumer utilities win.',
                },
            ],
        },
    },
    // Keep src/lib/util independent of sibling component folders (so add-component stays minimal)
    {
        files: ['src/lib/util/**/*.ts'],
        ignores: ['**/*.spec.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [...COMMON_RESTRICTED_IMPORTS, ...RXJS_RESTRICTED_IMPORTS],
                    patterns: [
                        {
                            regex: '^\\.\\./(?!util/)[\\w-]+/',
                            message:
                                'Files in src/lib/util must stay independent of component folders so copying a component does not drag in others.',
                        },
                    ],
                },
            ],
        },
    },
    // Allowlist for files with legitimate RxJS stream work (still blocks legacy forms/decorators/animations/@ngx-translate/core)
    {
        files: [
            ...RXJS_ALLOWLIST,
            'src/**/*.spec.ts',
            'portal/src/**/*.spec.ts',
            'status/src/**/*.spec.ts',
            'agent/**/*.spec.ts',
            'mcp-app/src/**/*.spec.ts',
            'chat-*/src/**/*.spec.ts',
            'mcp-app-host/src/**/*.spec.ts',
        ],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: COMMON_RESTRICTED_IMPORTS,
                },
            ],
        },
    },
    // Optional @ngx-translate/core bridge secondary entry point (permitted to import @ngx-translate/core and rxjs)
    {
        files: ['translate/src/**/*.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: CORE_RESTRICTED_IMPORTS,
                },
            ],
        },
    },
    // Table parts render on native table elements (<tr pui-row>, <th pui-header-cell>, <td pui-cell>)
    {
        files: ['src/lib/table/parts/*.ts'],
        rules: {
            '@angular-eslint/component-selector': [
                'error',
                {
                    type: 'attribute',
                    prefix: 'pui',
                    style: 'kebab-case',
                },
            ],
        },
    },
    // Spec files: allow minimal test host components without OnPush or pui-* host class
    {
        files: [
            'src/**/*.spec.ts',
            'portal/src/**/*.spec.ts',
            'status/src/**/*.spec.ts',
            'agent/**/*.spec.ts',
            'mcp-app/src/**/*.spec.ts',
            'chat-*/src/**/*.spec.ts',
            'mcp-app-host/src/**/*.spec.ts',
            'translate/src/**/*.spec.ts',
        ],
        rules: {
            '@angular-eslint/prefer-on-push-component-change-detection': 'off',
            '@angular-eslint/component-selector': 'off',
            'pui/host-class-convention': 'off',
            'pui/no-tailwind-raw-values': 'off',
        },
    },
    // Angular templates in practices-ui-tailwind (core + portal): tokens only, no [class] overrides on pui hosts, a11y rules at error
    {
        files: [
            'src/**/*.html',
            'portal/src/**/*.html',
            'status/src/**/*.html',
            'agent/**/*.html',
            'mcp-app/src/**/*.html',
            'chat-*/src/**/*.html',
            'mcp-app-host/src/**/*.html',
        ],
        plugins: { pui: puiPlugin },
        rules: {
            'pui/no-tailwind-raw-values': 'error',
            'pui/no-unsafe-html': 'error',
            'pui/no-host-class-binding-override': 'error',
            'pui/table-templates-microsyntax': 'error',
            'pui/no-inline-svg-or-icon-url': 'error',
            'pui/no-legacy-prefix': 'error',
            '@angular-eslint/template/alt-text': 'error',
            '@angular-eslint/template/click-events-have-key-events': 'error',
            '@angular-eslint/template/elements-content': 'error',
            '@angular-eslint/template/interactive-supports-focus': 'error',
            '@angular-eslint/template/role-has-required-aria': 'error',
            '@angular-eslint/template/valid-aria': 'error',
            '@angular-eslint/template/no-autofocus': 'error',
            '@angular-eslint/template/no-positive-tabindex': 'error',
            '@angular-eslint/template/table-scope': 'error',
        },
    },
];
