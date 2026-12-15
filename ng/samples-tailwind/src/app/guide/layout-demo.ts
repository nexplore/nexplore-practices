import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PuiArrowLinkComponent, PuiTeaserComponent } from '@nexplore/practices-ui-tailwind/portal';
import {
    PuiBadgeComponent,
    PuiButtonDirective,
    PuiButtonSpinnerComponent,
    PuiCardComponent,
    PuiCardHeaderDirective,
    PuiCardTitleDirective,
    PuiCardContentDirective,
    PuiDropdownButtonComponent,
    PuiIconComponent,
    PuiIconEnumerationComponent,
    PuiPanelComponent,
    PuiSeparatorComponent,
    PuiStepBoxComponent,
    PuiTooltipButtonComponent,
    PuiTwoColumnLayoutComponent,
} from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-layout-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiArrowLinkComponent,
        PuiTeaserComponent,
        PuiBadgeComponent,
        PuiButtonDirective,
        PuiButtonSpinnerComponent,
        PuiCardComponent,
        PuiCardHeaderDirective,
        PuiCardTitleDirective,
        PuiCardContentDirective,
        PuiDropdownButtonComponent,
        PuiIconComponent,
        PuiIconEnumerationComponent,
        PuiPanelComponent,
        PuiSeparatorComponent,
        PuiStepBoxComponent,
        PuiTooltipButtonComponent,
        PuiTwoColumnLayoutComponent,
    ],
    template: `
        @switch (path) {
            @case ('badge') {
                <div class="gap-stack-gap flex flex-wrap">
                    <pui-badge>New</pui-badge><pui-badge variant="success">Saved</pui-badge
                    ><pui-badge variant="outline">Draft</pui-badge>
                </div>
            }
            @case ('card') {
                <pui-card
                    ><header puiCardHeader><h2 puiCardTitle>Component guide</h2></header>
                    <p puiCardContent>Save examples to find them again in this visit.</p></pui-card
                >
            }
            @case ('separator') {
                <div class="gap-control-padding-x grid">Navigation<pui-separator />Form controls</div>
            }
            @case ('icons') {
                <div class="gap-control-padding-x flex flex-wrap">
                    @for (name of icons; track name) {
                        <span class="gap-stack-gap grid justify-items-center"
                            ><pui-icon [name]="name" />{{ name }}</span
                        >
                    }
                    <pui-icon-enumeration>1</pui-icon-enumeration>
                </div>
            }
            @case ('panel') {
                <pui-panel heading="Saved examples">Bookmarks last for this visit.</pui-panel>
            }
            @case ('two-columns') {
                <pui-two-column
                    horizontalDistribution="50/50"
                    mobileOrder="left first"
                    class="text-sm max-w-md"
                    style="--two-column-min: 6.25rem; --two-column-gap: var(--space-stack-gap)"
                >
                    <div left-column role="group" aria-label="Canton" class="grid gap-1 py-2">
                        <span class="text-muted-foreground px-2">Canton</span>
                        @for (item of cantons; track item.name) {
                            <button
                                type="button"
                                [attr.aria-pressed]="canton() === item"
                                (click)="canton.set(item)"
                                class="min-h-touch-min rounded-button hover:bg-muted aria-pressed:bg-accent aria-pressed:text-primary px-2 text-start"
                            >
                                {{ item.name }}
                            </button>
                        }
                    </div>
                    <div
                        right-column
                        class="bg-muted rounded-surface-md grid h-full content-start gap-1 p-2"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        <span class="text-muted-foreground">In {{ canton().name }}</span>
                        @for (city of canton().cities; track city) {
                            <span class="min-h-touch-min flex items-center">{{ city }}</span>
                        }
                    </div>
                </pui-two-column>
            }
            @case ('step-box') {
                <pui-step-box [step]="1" text="Choose a component" /><pui-step-box
                    [step]="2"
                    text="Review your selection"
                    [inactive]="true"
                />
            }
            @case ('teaser') {
                <pui-teaser title="Timeline" subtitle="Follow changes to the guide" />
            }
            @case ('button-spinner') {
                <button puiButton [busy]="true"><pui-button-spinner>Saving</pui-button-spinner></button>
            }
            @case ('dropdown-button') {
                <pui-dropdown-button [options]="options">Open example</pui-dropdown-button>
            }
            @case ('arrow-link') {
                <pui-arrow-link routerLink="/timeline" label="Timeline" />
            }
            @case ('tooltip') {
                Saved examples <pui-tooltip-button>Bookmarks last for this visit.</pui-tooltip-button>
            }
        }
    `,
})
export class LayoutDemo {
    readonly cantons = [
        { name: 'Bern', cities: ['Bern', 'Thun'] },
        { name: 'Vaud', cities: ['Lausanne'] },
    ];
    readonly canton = signal(this.cantons[0]);
    readonly preview = input<string>();
    private readonly _route = inject(ActivatedRoute);
    get path() {
        return this.preview() ?? this._route.snapshot.routeConfig?.path;
    }
    readonly icons = ['home', 'bookmark', 'menu', 'calendar', 'info', 'edit', 'check', 'close'];
    readonly options = [
        { labelTranslationKey: 'Timeline', routerLink: '/timeline' },
        { labelTranslationKey: 'Tabs', routerLink: '/tabs' },
    ];
}
