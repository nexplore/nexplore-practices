import '@angular/compiler';
import { signal } from '@angular/core';
import { expect, it } from '@jest/globals';
import { ShellCore, shellTier } from './shell-core';
import { NavigationCore, fromRouterConfig } from '../navigation-core/navigation-core';
import { StepperCore } from '../wizard-shell/wizard-shell';
it('keeps independent desktop choices across drawer changes', () => {
    const shell = new ShellCore();
    shell.toggle('end');
    expect(shell.open('start')).toBe(true);
    shell.resize(shellTier(599));
    expect(shell.open('start')).toBe(false);
    shell.toggle('start');
    shell.toggle('end');
    expect(shell.open('start')).toBe(false);
    shell.resize(shellTier(1200));
    expect(shell.open('end')).toBe(false);
    shell.resize(shellTier(599));
    expect(shell.drawer()).toBeNull();
});
it('filters nested destinations reactively and matches path segments', () => {
    const allowed = signal(false);
    const core = new NavigationCore(
        fromRouterConfig([
            { path: 'read', children: [{ path: 'more' }] },
            { path: 'alias', redirectTo: 'read' },
        ]),
        { visible: (node) => node.id === '/read' || allowed, match: 'prefix' },
    );
    expect(core.nodes()[0].children).toHaveLength(0);
    allowed.set(true);
    expect(core.nodes()[0].children?.[0].routerLink).toBe('/read/more');
    core.url.set('/reader');
    expect(core.active(core.nodes()[0])).toBe(false);
});
it('does not skip a pending gate', () => {
    const valid = signal(false);
    const steps = new StepperCore([{ label: 'a', valid }, { label: 'b' }, { label: 'c' }]);
    steps.go(2);
    expect(steps.index()).toBe(0);
    valid.set(true);
    steps.go(2);
    expect(steps.index()).toBe(2);
    expect(steps.completed(0)).toBe(true);
    expect(steps.completed(1)).toBe(false);
    valid.set(false);
    expect(steps.completed(0)).toBe(false);
    expect(steps.complete()).toBe(false);
});
