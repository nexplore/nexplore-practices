import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

setupZoneTestEnv({
    errorOnUnknownElements: true,
    errorOnUnknownProperties: true,
});

// jsdom does not implement ResizeObserver (used e.g. by the label directive) and does no layout anyway.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
        public observe() {}
        public unobserve() {}
        public disconnect() {}
    };
}
