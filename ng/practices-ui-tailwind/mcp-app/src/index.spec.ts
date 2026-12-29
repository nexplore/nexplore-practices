import { ApplicationRef, ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { z } from 'zod';
import {
    applyMcpTheme,
    injectPuiToolView,
    mcpHostVariables,
    PUI_MCP_THEME_TOKENS,
    PuiMcpAppBridge,
    PuiToolPrefillDirective,
} from './index';

setupZonelessTestEnv();

function deferred() {
    let complete: () => void;
    const promise = new Promise<void>((resolve) => {
        complete = resolve;
    });
    return { promise, resolve: () => complete() };
}

it('publishes only validated pairs and drops a superseded async result', async () => {
    const toolInput = signal({ query: 'first' });
    const toolResult = signal<{ structuredContent: unknown; isError?: boolean } | undefined>(undefined);
    TestBed.configureTestingModule({ providers: [{ provide: PuiMcpAppBridge, useValue: { toolInput, toolResult } }] });
    const app = TestBed.inject(ApplicationRef);
    const pending = deferred();
    const validating = deferred();
    const input = z.strictObject({ query: z.string().min(1) });
    const output = z.strictObject({ count: z.number() }).refine(async ({ count }) => {
        if (count === 1) {
            validating.resolve();
            await pending.promise;
        }
        return true;
    });
    const tool = TestBed.runInInjectionContext(() => injectPuiToolView(input, output));
    expect(tool.value()).toBeUndefined();
    expect(tool.invalid()).toBe(false);
    toolResult.set({ structuredContent: { count: 1 } });
    TestBed.tick();
    await validating.promise;
    toolInput.set({ query: 'second' });
    toolResult.set({ structuredContent: { count: 2 } });
    TestBed.tick();
    await app.whenStable();
    const current = { input: { query: 'second' }, result: { count: 2 } };
    expect(tool.value()).toEqual(current);
    pending.resolve();
    await pending.promise;
    await app.whenStable();
    expect(tool.value()).toEqual(current);
    toolResult.set({ structuredContent: { count: 3 }, isError: true });
    TestBed.tick();
    await app.whenStable();
    expect(tool.value()).toBeUndefined();
    expect(tool.invalid()).toBe(true);
    toolResult.set(undefined);
    TestBed.tick();
    expect(tool.value()).toBeUndefined();
    expect(tool.invalid()).toBe(false);
});

it('maps host colors in both directions, keeps brand and restores omitted defaults', () => {
    const root = document.createElement('div');
    root.style.setProperty('--primary', 'rebeccapurple');
    const values = mcpHostVariables({
        getPropertyValue: (key) => (key === '--background' ? 'snow' : key === '--foreground' ? 'black' : ''),
    });
    expect(values['--color-background-primary']).toBe('snow');
    expect(values['--color-text-primary']).toBe('black');
    expect(PUI_MCP_THEME_TOKENS).not.toHaveProperty('--primary');
    expect(PUI_MCP_THEME_TOKENS['--muted-foreground']).toBe('--color-text-secondary');
    expect(PUI_MCP_THEME_TOKENS['--radius-size-surface-sm']).toBe('--border-radius-sm');
    values['--color-border-primary'] = 'url(invalid)';
    applyMcpTheme(root, { theme: 'dark', styles: { variables: values } });
    expect(root.dataset.theme).toBe('dark');
    expect(root.style.getPropertyValue('--background')).toBe('snow');
    expect(root.style.getPropertyValue('--surface')).toBe('snow');
    expect(root.style.getPropertyValue('--border')).toBe('');
    applyMcpTheme(root, { theme: 'light' });
    expect(root.dataset.theme).toBe('light');
    expect(root.style.getPropertyValue('--background')).toBe('');
    expect(root.style.getPropertyValue('--primary')).toBe('rebeccapurple');
});

@Component({
    selector: 'pui-prefill-test',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField, PuiToolPrefillDirective],
    template: '<input [formField]="fields.query" puiToolPrefill="query"/>',
})
class Fixture {
    readonly data = signal({ query: '' });
    readonly fields = form(this.data);
}
it('marks prefills, ignores mismatched input and never overwrites user edits', () => {
    const toolInput = signal<Record<string, unknown>>({ query: 42 });
    TestBed.configureTestingModule({ providers: [{ provide: PuiMcpAppBridge, useValue: { toolInput } }] });
    const fixture = TestBed.createComponent(Fixture);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('');
    toolInput.set({ query: 'ink' });
    fixture.detectChanges();
    expect(fixture.componentInstance.data().query).toBe('ink');
    expect(input.dataset.origin).toBe('agent');
    input.value = 'pen';
    input.dispatchEvent(new Event('input'));
    toolInput.set({ query: 'new' });
    fixture.detectChanges();
    expect(fixture.componentInstance.data().query).toBe('pen');
    expect(input.dataset.origin).toBeUndefined();
});
