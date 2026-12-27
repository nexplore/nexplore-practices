import { CdkMenuModule } from '@angular/cdk/menu';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    DestroyRef,
    afterRenderEffect,
    ElementRef,
    Component,
    computed,
    effect,
    inject,
    Injectable,
    linkedSignal,
    VERSION,
    signal,
    viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import {
    PuiBadgeComponent,
    PuiBreadcrumbComponent,
    PuiBreadcrumbItemComponent,
    PuiCommandPaletteComponent,
    PuiActionRegistry,
    PuiFeedbackTriggerDirective,
    PuiIconComponent,
    PuiSkipLinkComponent,
    PuiNotificationCenterComponent,
    PuiSheetComponent,
    PuiFormFieldComponent,
    PuiLabelDirective,
    PuiInputDirective,
    provideIcons,
    PuiShortcutHelpDialogComponent,
    PuiToasterComponent,
    PuiToastService,
    PuiToolbarActionComponent,
    PuiToolbarComponent,
    PuiToolbarGroupComponent,
    PuiWorkspaceShellComponent,
    WorkspaceLayout,
    tabStacks,
    updateLayout,
} from '@nexplore/practices-ui-tailwind';
import { Appearance } from '../appearance';
import { ChatLayout } from '../agent-chat/chat-layout';
import { ChatLauncher } from '../agent-chat/chat-launcher';
import { readinessLabels } from './component-index';
import { Feature, features, matchesFeature } from './features';
import { GuideNavigationComponent } from './guide-navigation';
import { Related } from './related';
import { ComparisonPreview } from './comparison-preview';
import { guidance } from './guidance';

type Experience = 'touch' | 'desktop' | 'top' | 'workpanes';

function initialWorkspace(): WorkspaceLayout {
    const tab = (title: string) => ({ id: title, title });
    return {
        kind: 'split',
        id: 'comparison',
        orientation: 'horizontal',
        ratio: 0.5,
        first: { kind: 'tabs', id: 'reading', active: 'Select', tabs: [tab('Select'), tab('Radio buttons')] },
        second: {
            kind: 'tabs',
            id: 'alternative',
            active: 'Combobox',
            tabs: [tab('Combobox'), tab('Multiselect combobox')],
        },
    };
}

@Injectable({ providedIn: 'root' })
class GuideSession {
    readonly cards = signal(inject(DOCUMENT).documentElement.dataset.layout === 'touch');
    readonly saved = signal<Feature[]>([]);
    readonly notes = signal<Record<string, string>>({});
    readonly workspace = signal(initialWorkspace());
    readonly query = signal('');
    readonly group = signal('All');
}

@Component({
    selector: 'app-guide',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './guide.component.html',
    styleUrls: ['./guide-cards.css', './guide.component.css', './guide-compact.css', './guide-workpanes.css'],
    imports: [
        GuideNavigationComponent,
        ChatLauncher,
        ComparisonPreview,
        Related,
        PuiBadgeComponent,
        PuiBreadcrumbComponent,
        PuiBreadcrumbItemComponent,
        FormField,
        RouterLink,
        RouterOutlet,
        PuiSkipLinkComponent,
        PuiCommandPaletteComponent,
        PuiFeedbackTriggerDirective,
        PuiIconComponent,
        PuiNotificationCenterComponent,
        PuiSheetComponent,
        PuiFormFieldComponent,
        PuiInputDirective,
        PuiLabelDirective,
        CdkMenuModule,
        PuiShortcutHelpDialogComponent,
        PuiToasterComponent,
        PuiToolbarActionComponent,
        PuiToolbarComponent,
        PuiToolbarGroupComponent,
        PuiWorkspaceShellComponent,
    ],
    providers: [
        PuiToastService,
        provideIcons({
            keyboard:
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/></svg>',
            bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7 7 0 0 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7ZM10 20a2.5 2.5 0 0 0 4 0"/></svg>',
            guide: '<svg viewBox="0 0 100 100" fill="currentColor"><path d="M0 100V45L31 7V65L38 58V25L61 0V54L68 47V22L100 0V63L65 100Z"/></svg>',
            data: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/></svg>',
            mobile: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
            navigation:
                '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"><path d="m3 10 18-7-7 18-3-8z"/></svg>',
            bookmark:
                '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round"><path d="M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z"/></svg>',
            bookmarked:
                '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 22V5q0-3 3-3h10q3 0 3 3v17l-8-5z"/></svg>',
            workspace:
                '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 4v16m0-9h12"/></svg>',
            collection:
                '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
        }),
    ],
    host: {
        '[attr.data-mode]': "touch() ? 'touch' : 'desktop'",
        '[attr.data-layout]': 'mode()',
        '[attr.data-chat-page]': 'chat.page() || null',
    },
})
export class GuideComponent {
    readonly chat = inject(ChatLayout);
    readonly angularVersion = VERSION.major;
    private readonly router = inject(Router);
    readonly readinessLabels = readinessLabels;
    readonly example = computed<Feature | undefined>(() => {
        const path = this.router.lastSuccessfulNavigation()?.finalUrl?.root.children.primary?.segments[0]?.path;
        if (!path) return undefined;
        return (
            features.find((item) => item.route === `/${path}`) ?? {
                name: path,
                group: 'All',
                route: `/${path}`,
                description: '',
            }
        );
    });
    private readonly exampleTitle = viewChild<ElementRef<HTMLElement>>('exampleTitle');
    readonly appearance = inject(Appearance);
    private readonly root = inject(DOCUMENT).documentElement;
    private readonly view = inject(ChangeDetectorRef);
    private readonly toast = inject(PuiToastService);
    readonly layouts = [
        { id: 'desktop', name: 'Sidebar' },
        { id: 'top', name: 'Top navigation' },
        { id: 'workpanes', name: 'Workpanes' },
        { id: 'touch', name: 'Touch' },
    ] as const;
    readonly mode = signal<Experience>(
        this.layouts.find((layout) => layout.id === this.root.dataset.layout)?.id ?? 'touch'
    );
    readonly touch = computed(() => this.mode() === 'touch');
    readonly layoutName = computed(() => this.layouts.find((layout) => layout.id === this.mode())?.name);
    readonly summaries = signal(true);
    private readonly session = inject(GuideSession);
    readonly cards = this.session.cards;
    readonly query = this.session.query;
    readonly emptyMessage = 'No features here yet. Try another collection or clear the search.';
    readonly search = form(this.query);
    readonly group = this.session.group;
    readonly collection = form(this.group);
    readonly groups = ['All', ...new Set(features.map((item) => item.group)), 'Saved'];
    readonly groupIcons: Record<string, string> = {
        All: 'collection',
        Agents: 'keyboard',
        'Layout & typography': 'guide',
        'Form controls': 'edit',
        'Form concepts': 'guide',
        Actions: 'menu',
        Data: 'data',
        'Feedback & notifications': 'feedback',
        Navigation: 'navigation',
        Desktop: 'workspace',
        Mobile: 'mobile',
        Other: 'file',
        Saved: 'bookmark',
    };
    readonly saved = this.session.saved;
    readonly selected = signal<Feature | null>(null);
    readonly visible = computed(() => {
        const group = this.workpanes() ? 'All' : this.group();
        const search = this.query().toLowerCase().trim();
        const source =
            group === 'Saved' ? this.saved() : features.filter((item) => group === 'All' || item.group === group);
        return source.filter((item) => matchesFeature(item, search));
    });
    readonly workspace = this.session.workspace;
    readonly resultCount = computed(() => {
        const count = this.visible().length;
        return `${count} feature${count === 1 ? '' : 's'}`;
    });
    readonly byName = new Map(features.map((item) => [item.name, item]));
    readonly touchWorkspace = signal(false);
    readonly workpanes = computed(() => this.mode() === 'workpanes' && !this.example());
    readonly workspaceOpen = computed(() => this.workpanes() || (this.touch() && this.touchWorkspace()));
    readonly guide = new Map(Object.entries(guidance));
    readonly stacks = computed(() => tabStacks(this.workspace()));
    readonly activeDocuments = computed(() => new Set(this.stacks().map((stack) => stack.active)));
    readonly tabCount = computed(() => this.stacks().reduce((count, stack) => count + stack.tabs.length, 0));
    readonly pane = signal<string | undefined>('reading');
    readonly sidebar = computed(() =>
        this.groups.map((category) => ({
            category,
            items:
                category === 'Saved'
                    ? this.saved()
                    : features.filter((item) => category === 'All' || item.group === category),
        }))
    );
    readonly expanded = linkedSignal(() => this.example()?.group ?? this.group());
    readonly counts = computed(() => new Map(this.sidebar().map(({ category, items }) => [category, items.length])));
    readonly sections = computed(() =>
        this.groups
            .slice(1, -1)
            .map((group) => ({ group, items: this.visible().filter((item) => item.group === group) }))
            .filter((section) => section.items.length)
    );
    readonly notes = this.session.notes;
    readonly draft = signal('');
    readonly note = form(this.draft);

    constructor() {
        afterRenderEffect(() => {
            if (this.chat.page() || !this.example()) return;
            const heading = this.exampleTitle()?.nativeElement;
            heading?.focus({ preventScroll: true });
            heading?.closest('.example')?.scrollTo(0, 0);
            this.root.scrollTo(0, 0);
        });
        effect(() => {
            if (this.example()) this.selected.set(null);
        });
        effect(() => {
            this.root.dataset.layout = this.mode();
            try {
                localStorage.setItem('guide-experience', this.mode());
            } catch {
                return;
            }
        });
        const registry = inject(PuiActionRegistry);
        const destroy = inject(DestroyRef);
        for (const feature of features) {
            destroy.onDestroy(
                registry.register({
                    id: feature.name,
                    title: feature.name,
                    annotations: { readOnlyHint: true },
                    group: feature.group,
                    run: () => this.openFeature(feature),
                })
            );
        }
    }

    async showCollection(group: string) {
        if (this.example() && !(await this.router.navigateByUrl('/'))) return;
        this.group.set(group);
        this.expanded.set(group);
        this.query.set('');
        this.touchWorkspace.set(false);
    }

    async showWorkspace() {
        if (this.example() && !(await this.router.navigateByUrl('/'))) return;
        this.touchWorkspace.set(true);
    }

    openFeature(item: Feature) {
        if (this.workpanes()) return this.openDocument(item.name);
        void this.router.navigateByUrl(item.route);
    }

    async switchTo(mode: Experience) {
        if (mode === 'workpanes' && this.example()) {
            const current = this.example();
            if (!(await this.router.navigateByUrl('/'))) return;
            if (current) this.openDocument(current.name);
        }
        if (this.mode() === mode) return;
        this.touchWorkspace.set(false);
        const document = this.root.ownerDocument;
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.mode.set(mode);
            return;
        }
        document.startViewTransition(() => {
            this.mode.set(mode);
            this.view.detectChanges();
        });
    }

    inspect(item: Feature) {
        this.draft.set(this.notes()[item.name] ?? '');
        this.selected.set(item);
    }

    saveNote(item: Feature) {
        if (!this.draft().trim()) return;
        this.notes.update((notes) => ({ ...notes, [item.name]: this.draft().trim() }));
        this.selected.set(null);
        this.toast.show('Note saved for this visit');
    }

    toggle(item: Feature) {
        const removing = this.saved().includes(item);
        this.saved.update((items) => (removing ? items.filter((feature) => feature !== item) : [...items, item]));
    }

    openDocument(name: string) {
        const item = this.byName.get(name);
        if (!item) return;
        const stacks = tabStacks(this.workspace());
        const stack = stacks.find((node) => node.tabs.some((tab) => tab.id === item.name));
        const target = stack ?? stacks.find((node) => node.id === this.pane()) ?? stacks[0];
        this.pane.set(target.id);
        this.workspace.update((layout) =>
            updateLayout(layout, target.id, (node) =>
                node.kind === 'tabs'
                    ? {
                          ...node,
                          active: item.name,
                          tabs: stack ? node.tabs : [...node.tabs, { id: item.name, title: item.name }],
                      }
                    : node
            )
        );
    }
}
