import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
    PuiAgentOriginDirective,
    PuiButtonDirective,
    PuiChatToolPart,
    PuiIconComponent,
} from '@nexplore/practices-ui-tailwind';
import { guideByName } from '../guide/catalog-search';
import { colorModes } from '../appearance';
import { guidance } from '../guide/guidance';
import { GuideActions } from './guide-actions';
import { exampleLinks, matchingCollection } from './guide-tools';

/** Navigation stays in the host. The sandbox has no authority to choose where a guide button goes. */
@Component({
    selector: 'app-guide-answer',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenu, CdkMenuItem, CdkMenuTrigger, PuiAgentOriginDirective, PuiButtonDirective, PuiIconComponent],
    host: { class: 'guide-answer' },
    template: `
        @if (page(); as info) {
            <section>
                <h3>{{ info.page }}</h3>
                @if (info.entry; as entry) {
                    <p>{{ advice[entry.name].use }}</p>
                    <p>{{ advice[entry.name].caution }}</p>
                } @else {
                    <p>{{ info.examples }} examples · {{ info.collection }} · {{ info.saved.length }} saved</p>
                    <p>Search for a control, compare two names or open an example beside this conversation.</p>
                    <p>Try “Button inputs”, “Open Signal Forms” or “Save form controls”.</p>
                }
                <small>{{ info.theme }} · {{ info.colorMode }} mode</small>
                @if (!info.entry) {
                    <small>Open Appearance to switch themes or ask for “Dark mode”.</small>
                }
                @if (info.saved.length) {
                    <p>Saved · {{ info.saved.join(' · ') }}</p>
                }
            </section>
        }
        @if (links().length || collection()) {
            <div
                class="example-links"
                [attr.data-pair]="links().length === 2 ? '' : null"
                role="group"
                aria-label="Open live examples"
            >
                @for (item of primaryLinks(); track item.name) {
                    <button type="button" puiButton size="small" (click)="guide.open(item)">
                        Open {{ item.name }} <pui-icon name="arrow-right" size="xs" />
                    </button>
                }
                @if (collection(); as group) {
                    <button type="button" puiButton size="small" (click)="guide.showCollection(group.name)">
                        Browse all {{ group.total }} examples <pui-icon name="arrow-right" size="xs" />
                    </button>
                } @else if (links().length > 2) {
                    <button type="button" puiButton size="small" [cdkMenuTriggerFor]="more">
                        More examples <pui-icon name="chevron-down" size="xs" />
                    </button>
                    <ng-template #more>
                        <div cdkMenu class="pui-split-menu" aria-label="More examples">
                            @for (item of links().slice(1); track item.name) {
                                <button type="button" cdkMenuItem (cdkMenuItemTriggered)="guide.open(item)">
                                    {{ item.name }}
                                </button>
                            }
                        </div>
                    </ng-template>
                }
            </div>
        }
        @if (saved(); as items) {
            <section>
                <strong puiAgentOrigin="agent-chat">Saved for this visit</strong>
                <p>{{ items.join(' · ') }}</p>
                <button type="button" puiButton size="small" (click)="guide.showCollection('Saved')">View Saved</button>
            </section>
        }
        @if (opened(); as item) {
            <section>
                <strong puiAgentOrigin="agent-chat">Opened {{ item.name }}</strong>
                <p>{{ item.description }}</p>
            </section>
        }
        @if (mode(); as selected) {
            <section>
                <strong puiAgentOrigin="agent-chat">{{ selected }} mode selected</strong>
                <p>Change it anytime in Appearance.</p>
            </section>
        }
        @if (part().state === 'error' && part().name === 'set_color_mode') {
            <section>Choose Light, Dark or System mode.</section>
        }
        @if (part().state === 'error' && (part().name === 'open_example' || part().name === 'save_components')) {
            <section>Use a guide name like “Combobox”. You can also save a collection like “Form controls”.</section>
        }
    `,
    styleUrl: './guide-answer.css',
})
export class GuideAnswer {
    readonly part = input.required<PuiChatToolPart>();
    protected readonly guide = inject(GuideActions);
    protected readonly advice = guidance;
    private readonly data = computed(() => (this.part().state === 'complete' ? this.part().result?.data : undefined));
    protected readonly page = computed(() => {
        const data = this.data();
        if (
            this.part().name !== 'current_page' ||
            !data ||
            typeof data !== 'object' ||
            !('page' in data) ||
            typeof data.page !== 'string'
        )
            return;
        const info = data as ReturnType<GuideActions['describePage']>;
        return {
            ...info,
            entry: guideByName.get(info.page),
            collection: 'collection' in info ? info.collection : undefined,
            examples: 'examples' in info ? info.examples : undefined,
        };
    });
    protected readonly collection = computed(() =>
        this.part().name === 'search_components' ? matchingCollection(this.data()) : undefined
    );
    protected readonly links = computed(() => {
        if (this.part().name === 'search_components') return exampleLinks(this.data());
        const page = this.page();
        if (!page) return [];
        if (!page.entry) return exampleLinks({ items: page.saved.slice(0, 3).map((name) => ({ name })) });
        return adviceLinks(page.entry.name);
    });
    protected readonly primaryLinks = computed(() =>
        this.links().length > 2 ? this.links().slice(0, 1) : this.links()
    );
    protected readonly saved = computed(() => {
        const rows = this.data();
        if (this.part().name !== 'save_components' || !Array.isArray(rows)) return;
        const items = rows.flatMap((row) =>
            row?.status === 'applied' && guideByName.has(row.id) ? [String(row.id)] : []
        );
        return items.length ? items : undefined;
    });
    protected readonly opened = computed(() => {
        const data = this.data();
        return this.part().name === 'open_example' &&
            data &&
            typeof data === 'object' &&
            'opened' in data &&
            data.opened === true &&
            'example' in data &&
            typeof data.example === 'string'
            ? guideByName.get(data.example)
            : undefined;
    });
    protected readonly mode = computed(() => {
        const data = this.data();
        if (this.part().name !== 'set_color_mode' || !data || typeof data !== 'object' || !('mode' in data)) return;
        return colorModes.find((mode) => mode === data.mode);
    });
}

function adviceLinks(name: keyof typeof guidance) {
    return guidance[name].related.slice(0, 2).flatMap((related) => guideByName.get(related) ?? []);
}
