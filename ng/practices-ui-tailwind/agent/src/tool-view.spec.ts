import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import type { PuiChangeSetDto } from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { appToolAction, type defineAppTool, type PuiToolViewData } from './index';
import { findProduct, productFilter, productResult } from './stories/product.tool';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('infers both sides of a lazy view from its schemas', async () => {
    const component = await findProduct.view();
    const input = { query: 'pen' };
    const result = await findProduct.run(input, { signal: new AbortController().signal, origin: 'user' });
    TestBed.configureTestingModule({
        providers: [
            {
                provide: PuiMcpAppBridge,
                useValue: { toolInput: signal(input), toolResult: signal({ structuredContent: result }) },
            },
        ],
    });
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    expect(fixture.componentInstance.tool.value()?.result.matches).toEqual(['Pencil', 'Pen']);
    expect(fixture.nativeElement.textContent).toContain('pen — Pencil, Pen');
});

// Compile-only calls exercise overload inference without evaluating deliberately invalid definitions.
export async function checkToolTypes(define: typeof defineAppTool) {
    const read = {
        name: 'search',
        description: 'Search records',
        input: productFilter,
        output: productResult,
        annotations: { readOnlyHint: true } as const,
        run: findProduct.run,
    };
    class WrongInput {
        declare readonly tool: PuiToolViewData<{ query: number }, { matches: string[] }>;
    }
    class WrongResult {
        declare readonly tool: PuiToolViewData<{ query: string }, { matches: number[] }>;
    }
    class NarrowResult {
        declare readonly tool: PuiToolViewData<{ query: string }, { matches: string[]; required: string }>;
    }
    class ProposalView {
        declare readonly tool: PuiToolViewData<{ query: string }, PuiChangeSetDto>;
    }
    const tool = define({ ...read, view: () => import('./stories/product-view').then((m) => m.ProductView) });
    const action = appToolAction(tool, () => ({ query: 'pencil' }));
    // @ts-expect-error The default input must match the tool's input schema.
    appToolAction(tool, () => ({ query: 42 }));
    const result = await action.run({ query: 'ink' }, { signal: new AbortController().signal, origin: 'user' });
    result.matches[0].toUpperCase();
    // @ts-expect-error Adapting the tool to an action preserves its result type.
    result.matches[0].toFixed();
    // @ts-expect-error The loader must reference a real export.
    define({ ...read, view: () => import('./stories/product-view').then((m) => m.MissingView) });
    // @ts-expect-error A class without a typed tool binding cannot render this tool.
    define({ ...read, view: async () => Date });
    // @ts-expect-error Module and component name strings are not loaders.
    define({ ...read, view: { module: './stories/product-view', component: 'ProductView' } });
    // @ts-expect-error A view cannot change the input type inferred from the schema.
    define({ ...read, view: async () => WrongInput });
    // @ts-expect-error The view cannot widen the schema or the handler result to a union.
    define({ ...read, view: async () => WrongResult });
    // @ts-expect-error A view cannot require an additional field the result does not provide.
    define({ ...read, view: async () => NarrowResult });
    // @ts-expect-error A read view requires a result schema for the host boundary.
    define({ ...read, output: undefined, view: tool.view });
    // @ts-expect-error The handler and result schema must agree.
    define({ ...read, run: async () => ({ matches: [1] }), view: tool.view });
    const narrowRun = async (input: { query: 'fixed' }) => ({ matches: [input.query] });
    // @ts-expect-error The schema accepts any query, including values other than "fixed".
    define({ ...read, run: narrowRun, view: tool.view });
    const proposal = {
        name: 'edit',
        description: 'Review changes',
        input: productFilter,
        annotations: { consequentialHint: true } as const,
        run: async () => ({ version: 1 as const, summary: 'Edit', rows: [] }),
        view: async () => ProposalView,
        commit: async () => [],
    };
    define(proposal);
    const narrowCommit = async (input: { query: 'fixed' }) => [{ id: input.query, status: 'applied' as const }];
    // @ts-expect-error The commit must also accept every validated input.
    define({ ...proposal, commit: narrowCommit });
    // @ts-expect-error A proposal view must handle a change set.
    define({ ...proposal, view: tool.view });
}
