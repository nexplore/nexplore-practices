import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectPuiToolView } from '@nexplore/practices-ui-tailwind/mcp-app';
import { productFilter, productResult } from './product.tool';

@Component({
    selector: 'pui-product-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-product-view' },
    template: `
        @if (tool.value(); as data) {
            <output>{{ data.input.query }} — {{ data.result.matches.join(', ') || 'No matches' }}</output>
        } @else if (tool.invalid()) {
            <p role="alert">The search result is invalid.</p>
        }
    `,
})
export class ProductView {
    readonly tool = injectPuiToolView(productFilter, productResult);
}
