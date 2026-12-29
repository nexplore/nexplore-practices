import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { PuiIconComponent, PuiTabsComponent } from '@nexplore/practices-ui-tailwind';
import { injectPuiToolView } from '@nexplore/practices-ui-tailwind/mcp-app';
import { guideInput, guideResult, type GuideResult } from './guide.tool';

let nextPanel = 0;

/** The same guide content works in a sandboxed MCP view and directly in the guide. */
@Component({
    selector: 'app-guide-reference',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, PuiTabsComponent],
    host: { class: 'guide-reference' },
    templateUrl: './guide-reference.component.html',
    styleUrl: './guide-reference.css',
})
export class GuideReference {
    readonly result = input.required<GuideResult>();
    protected readonly panel = 'guide-reference-' + ++nextPanel;
    protected readonly tabs = computed(() => {
        const api = this.result().items.flatMap((item) => item.api);
        const tabs = [{ id: 'use', label: 'Usage' }];
        if (api.length) tabs.push({ id: 'api', label: 'API' });
        if (this.result().items.some((entry) => entry.demo) || api.some((part) => part.example || part.addComponent))
            tabs.push({ id: 'code', label: 'Code' });
        if (api.some((part) => part.hostClass || part.tokens.length || part.variants.length))
            tabs.push({ id: 'styles', label: 'Styles' });
        return tabs.length === 1
            ? []
            : tabs.map((item) => ({ ...item, tabId: this.panel + '-' + item.id, controls: this.panel }));
    });
    protected readonly active = linkedSignal<string>(() => {
        const section = this.result().section;
        if (!section || !this.tabs().length) return 'use';
        return this.tabs().some(({ id }) => id === section) ? section : this.tabs()[1].id;
    });
    protected readonly entries = computed(() => {
        const tab = this.active();
        return this.result().items.map((item) => ({
            ...item,
            parts: item.api.filter((part) => tab !== 'code' || part.example || part.addComponent),
        }));
    });
}

@Component({
    selector: 'app-guide-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [GuideReference],
    host: { class: 'guide-view' },
    template: `
        @if (tool.value(); as data) {
            <app-guide-reference [result]="data.result" />
        } @else if (tool.invalid()) {
            <p role="alert">This component reference could not be read.</p>
        }
    `,
})
export class GuideView {
    readonly tool = injectPuiToolView(guideInput, guideResult);
}
