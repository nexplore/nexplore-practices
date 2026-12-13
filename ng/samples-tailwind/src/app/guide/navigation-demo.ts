import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { form, FormField } from '@angular/forms/signals';
import {
    NavigationCore,
    PuiNavTreeComponent,
    PuiNavListDirective,
    PuiNavGroupComponent,
    PuiSidebarShellComponent,
    PuiSidebarComponent,
    PuiMenubarComponent,
    PuiTopnavShellComponent,
    PuiSheetComponent,
    PuiShellResponsiveDirective,
    PuiShellToggleDirective,
    PuiShellRegionDirective,
    PuiShellBreakpointDirective,
    PuiDocsShellComponent,
    PuiTocComponent,
    PuiScrollSpyDirective,
    PuiTwoColumnNavComponent,
    PuiSkipLinkComponent,
    PuiButtonDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
} from '@nexplore/practices-ui-tailwind';
import { WizardDemo } from './wizard-demo';

@Component({
    selector: 'app-navigation-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        FormField,
        PuiFormFieldComponent,
        PuiInputDirective,
        PuiLabelDirective,
        PuiNavTreeComponent,
        PuiNavListDirective,
        PuiNavGroupComponent,
        PuiSidebarShellComponent,
        PuiSidebarComponent,
        PuiMenubarComponent,
        PuiTopnavShellComponent,
        WizardDemo,
        PuiSheetComponent,
        PuiShellResponsiveDirective,
        PuiShellToggleDirective,
        PuiShellRegionDirective,
        PuiShellBreakpointDirective,
        PuiDocsShellComponent,
        PuiTocComponent,
        PuiScrollSpyDirective,
        PuiTwoColumnNavComponent,
        PuiSkipLinkComponent,
        PuiButtonDirective,
    ],
    host: { class: 'grid min-w-0 gap-control-padding-x' },
    template: `
        @switch (path) {
            @case ('navigation-tree') {
                <pui-nav-tree [core]="nav" />
            }
            @case ('menu-bar') {
                <pui-menubar [core]="nav" />
            }
            @case ('navigation-list') {
                <nav puiNavList>
                    <pui-nav-group [open]="true"
                        ><span puiNavHeading>Examples</span> <a puiNavItem routerLink="/timeline">Timeline</a
                        ><a puiNavItem routerLink="/tabs">Tabs</a>
                    </pui-nav-group>
                </nav>
            }
            @case ('sidebar-shell') {
                <pui-sidebar-shell class="h-80"
                    ><button puiTopBar puiButton puiShellToggle="start">Navigation</button>
                    <pui-sidebar><pui-nav-tree [core]="nav" /></pui-sidebar>
                    <p class="p-4">Examples open in the guide.</p>
                </pui-sidebar-shell>
            }
            @case ('top-navigation') {
                <pui-topnav-shell
                    ><pui-menubar [core]="nav" />
                    <p class="p-4">Examples open in the guide.</p></pui-topnav-shell
                >
            }
            @case ('documentation-shell')
            @case ('table-of-contents') {
                <pui-docs-shell
                    ><pui-sidebar><pui-nav-tree [core]="nav" /></pui-sidebar>
                    <article class="grid gap-4 p-4" puiScrollSpy #spy="puiScrollSpy">
                        @for (topic of topics; track topic.id) {
                            <section class="min-h-48">
                                <h2 [id]="preview() ? preview() + '-' + topic.id : topic.id">{{ topic.label }}</h2>
                                <p>{{ topic.text }}</p>
                            </section>
                        }
                    </article>
                    <pui-toc [spy]="spy" />
                </pui-docs-shell>
            }
            @case ('two-column-navigation') {
                <pui-two-column-nav heading="On this page">
                    @for (topic of topics; track topic.id) {
                        <section class="min-h-48">
                            <h2 [id]="preview() ? preview() + '-' + topic.id : topic.id">{{ topic.label }}</h2>
                            <p>{{ topic.text }}</p>
                        </section>
                    }
                </pui-two-column-nav>
            }
            @case ('skip-link') {
                <p>Tab to reveal the skip link before the menu.</p>
                <pui-skip-link href="#skip-target">Skip menu</pui-skip-link> <pui-menubar [core]="nav" /><button
                    puiButton
                    id="skip-target"
                    routerLink="/timeline"
                >
                    Open timeline
                </button>
            }
            @case ('wizard') {
                <app-wizard-demo [routeParam]="preview() ? undefined : 'step'" />
            }
            @case ('adaptive-sheet') {
                <div class="grid max-w-xl gap-control-padding-x">
                    <button puiButton class="justify-self-start" (click)="draft.set(note()); editor.open.set(true)">
                        Edit note
                    </button>
                    @if (note()) {
                        <p class="whitespace-pre-wrap break-words">{{ note() }}</p>
                    }
                    @if (!preview()) {
                        <p class="text-sm text-muted-foreground">
                            Phones open from the bottom. Wide screens open from the side. On tablets, touch opens from
                            the bottom, while a mouse or keyboard opens from the side.
                        </p>
                    }
                </div>
                <pui-sheet
                    #editor
                    side="auto"
                    titleKey="Edit note"
                    [snapPoints]="['65%', '92%']"
                    class="[--sheet-drawer-width:28rem]"
                >
                    <h2 slot="title" class="m-0">Edit note</h2>
                    <div class="grid gap-control-padding-x">
                        <p class="text-sm text-muted-foreground">
                            {{ editor.resolvedSide() === 'bottom' ? 'Bottom sheet' : 'Side drawer' }} · Opened with
                            {{ editor.interaction() }}
                        </p>
                        <pui-form-field>
                            <label puiLabel>Note for this visit</label>
                            <textarea puiInput rows="4" [formField]="noteField"></textarea>
                        </pui-form-field>
                        @if (editor.interaction() === 'keyboard') {
                            <p class="text-sm text-muted-foreground">Escape cancels without saving.</p>
                        }
                    </div>
                    <button slot="actions" type="button" puiButton (click)="editor.open.set(false)">Cancel</button>
                    <button slot="actions" type="button" puiButton variant="primary" (click)="note.set(draft()); editor.open.set(false)">Save note</button>
                </pui-sheet>
            }
            @case ('sheet') {
                <div class="flex flex-wrap gap-stack-gap">
                    @for (edge of edges; track edge) {
                        <button puiButton (click)="sheet.open.set(true)">Open from {{ edge }}</button>
                        <pui-sheet #sheet [side]="edge" titleKey="Examples"
                            ><h2>Examples</h2>
                            <pui-nav-tree [core]="nav"
                        /></pui-sheet>
                    }
                </div>
            }
            @case ('regions') {
                <div puiShellResponsive>
                    <button puiButton puiShellToggle="start">Toggle navigation</button>
                    <p [puiShellBreakpoint]="['compact']">Compact layout</p>
                    <aside puiShellRegion="start"><pui-nav-tree [core]="nav" /></aside>
                </div>
            }
        }
    `,
})
export class NavigationDemo {
    readonly note = signal('');
    readonly draft = signal('');
    readonly noteField = form(this.draft);
    readonly preview = input<string>();
    private readonly _route = inject(ActivatedRoute);
    get path() {
        return this.preview() ?? this._route.snapshot.routeConfig?.path;
    }
    readonly edges = ['start', 'end', 'top', 'bottom'] as const;
    readonly topics = [
        { id: 'browse', label: 'Browse', text: 'Find components by name or collection.' },
        { id: 'save', label: 'Save', text: 'Bookmarks keep examples together for this visit.' },
        { id: 'compare', label: 'Compare', text: 'Open examples in the workspace to organize them in tabs.' },
    ];
    readonly nav = new NavigationCore(
        [
            {
                id: 'forms',
                label: 'Forms',
                children: [
                    { id: 'select', label: 'Select', routerLink: '/select' },
                    { id: 'calendar', label: 'Calendar', routerLink: '/calendar' },
                ],
            },
            { id: 'tabs', label: 'Tabs', routerLink: '/tabs' },
            { id: 'timeline', label: 'Timeline', routerLink: '/timeline' },
        ],
        { expanded: ['forms'] },
    );
}
