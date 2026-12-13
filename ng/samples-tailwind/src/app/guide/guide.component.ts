import { CdkMenuModule } from '@angular/cdk/menu';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    afterRenderEffect,
    ElementRef,
    Component,
    computed,
    effect,
    inject,
    Injectable,
    VERSION,
    signal,
    viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import {
    PUI_TABLE,
    PuiBreadcrumbComponent,
    PuiBreadcrumbItemComponent,
    PuiToolbarActionComponent,
    PuiToolbarGroupComponent,
    PuiCommandPaletteComponent,
    PuiCommandRegistry,
    PuiContextMenuDirective,
    PuiFeedbackTriggerDirective,
    PuiIconComponent,
    PuiSkipLinkComponent,
    PuiNotificationCenterComponent,
    PuiSheetComponent,
    PuiFormFieldComponent,
    PuiLabelDirective,
    PuiInputDirective,
    provideIcons,
    PuiSwipeActionsDirective,
    PuiShortcutHelpDialogComponent,
    PuiToasterComponent,
    PuiToastService,
    PuiToolbarComponent,
    PuiWorkspaceShellComponent,
    WorkspaceLayout,
    TableSort,
    tabStacks,
    updateLayout,
} from '@nexplore/practices-ui-tailwind';
import { Appearance } from '../appearance';
import { Feature, features, matchesFeature } from './features';
import { GuideNavigationComponent } from './guide-navigation';
import { Related } from './related';

type Experience = 'touch' | 'desktop';

function initialWorkspace(): WorkspaceLayout {
    return {
        kind: 'split',
        id: 'guide',
        orientation: 'horizontal',
        ratio: 0.5,
        first: {
            kind: 'tabs',
            id: 'reading',
            active: 'Grid table',
            tabs: [{ id: 'Grid table', title: 'Grid table' }],
        },
        second: {
            kind: 'tabs',
            id: 'reference',
            active: 'Native table',
            tabs: [{ id: 'Native table', title: 'Native table' }],
        },
    };
}

@Injectable({ providedIn: 'root' })
class GuideSession {
    readonly compact = signal(true);
    readonly saved = signal<Feature[]>([]);
    readonly notes = signal<Record<string, string>>({});
    readonly workspace = signal(initialWorkspace());
    readonly sizes = signal<Record<string, number>>({});
    readonly columns = signal<Record<string, boolean>>({});
    readonly sorting = signal<readonly TableSort[]>([]);
    readonly query = signal('');
    readonly group = signal('All');
}

@Component({
    selector: 'app-guide',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './guide.component.html',
    styleUrls: ['./guide-cards.css', './guide.component.css', './guide-compact.css'],
    imports: [
        PUI_TABLE,
        GuideNavigationComponent,
        Related,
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
        PuiSwipeActionsDirective,
        CdkMenuModule,
        PuiContextMenuDirective,
        PuiShortcutHelpDialogComponent,
        PuiToasterComponent,
        PuiToolbarComponent,
        PuiToolbarActionComponent,
        PuiToolbarGroupComponent,
        PuiWorkspaceShellComponent,
    ],
    providers: [
        PuiCommandRegistry,
        PuiToastService,
        provideIcons({
            guide: '<svg viewBox="0 0 100 100" fill="currentColor"><path d="M0 100V45L31 7V65L38 58V25L61 0V54L68 47V22L100 0V63L65 100Z"/></svg>',
            data: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/></svg>',
            mobile: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
            navigation: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round"><path d="m3 10 18-7-7 18-3-8z"/></svg>',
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
    host: { '[attr.data-mode]': 'mode()' },
})
export class GuideComponent {
    readonly angularVersion = VERSION.major;
    private readonly router = inject(Router);
    readonly example = computed(() => {
        const path = this.router.lastSuccessfulNavigation()?.finalUrl?.root.children.primary?.segments[0]?.path;
        if (!path) return undefined;
        return features.find((item) => item.route === `/${path}`) ?? { name: path, group: 'All', route: `/${path}`, demo: undefined, description: '' };
    });
    private readonly exampleTitle = viewChild<ElementRef<HTMLElement>>('exampleTitle');
    readonly appearance = inject(Appearance);
    private readonly root = inject(DOCUMENT).documentElement;
    private readonly view = inject(ChangeDetectorRef);
    private readonly toast = inject(PuiToastService);
    readonly mode = signal<Experience>(this.root.dataset.experience === 'desktop' ? 'desktop' : 'touch');
    readonly touch = computed(() => this.mode() === 'touch');
    readonly summaries = signal(true);
    private readonly session = inject(GuideSession);
    readonly compact = this.session.compact;
    readonly query = this.session.query;
    readonly emptyMessage = 'No features here yet. Try another collection or clear the search.';
    readonly search = form(this.query);
    readonly group = this.session.group;
    readonly collection = form(this.group);
    readonly groups = ['All', ...new Set(features.map((item) => item.group)), 'Saved'];
    readonly groupIcons: Record<string, string> = {
        All: 'collection',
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
    readonly selection = signal<readonly Feature[]>([]);
    readonly sizes = this.session.sizes;
    readonly columns = this.session.columns;
    readonly sorting = this.session.sorting;
    readonly layoutChanged = computed(
        () =>
            !this.compact() ||
            Object.keys(this.columns()).length + Object.keys(this.sizes()).length + this.sorting().length > 0,
    );
    readonly visible = computed(() => {
        const group = this.group();
        const search = this.query().toLowerCase().trim();
        const source =
            group === 'Saved' ? this.saved() : features.filter((item) => group === 'All' || item.group === group);
        return source.filter((item) => matchesFeature(item, search));
    });
    readonly rowId = (item: Feature) => item.name;
    readonly workspace = this.session.workspace;
    readonly resultCount = computed(() => {
        const count = this.visible().length;
        return `${count} feature${count === 1 ? '' : 's'}`;
    });
    readonly byName = new Map(features.map((item) => [item.name, item]));
    readonly workspaceOpen = signal(false);
    private readonly shell = viewChild(PuiWorkspaceShellComponent);
    private readonly pane = signal('reading');
    readonly counts = computed(() => new Map(
        this.groups.map((group) => [group, features.filter((item) => group === 'All' || (group === 'Saved' ? this.saved().includes(item) : item.group === group)).length]),
    ));
    readonly sections = computed(() =>
        this.groups
            .slice(1, -1)
            .map((group) => ({ group, items: this.visible().filter((item) => item.group === group) }))
            .filter((section) => section.items.length),
    );
    readonly notes = this.session.notes;
    readonly draft = signal('');
    readonly note = form(this.draft);
    readonly actions = new Map(
        features.map((item) => [item, [{ label: 'Open in workspace', run: () => this.openDocument(item) }]]),
    );

    constructor() {
        afterRenderEffect(() => {
            if (!this.example()) return;
            const heading = this.exampleTitle()?.nativeElement;
            heading?.focus({ preventScroll: true });
            heading?.closest('.example')?.scrollTo(0, 0);
            this.root.scrollTo(0, 0);
        });
        effect(() => {
            if (this.example()) this.selected.set(null);
        });
        effect(() => this.shell()?.core.activePane.set(this.pane()));
        effect(() => {
            this.root.dataset.experience = this.mode();
            try {
                localStorage.setItem('guide-experience', this.mode());
            } catch {
                return;
            }
        });
        const registry = inject(PuiCommandRegistry);
        for (const feature of features) {
            registry.register({
                id: feature.name,
                label: feature.name,
                group: feature.group,
                run: () => this.openFeature(feature),
            });
        }
    }

    async showCollection(group: string) {
        if (this.example() && !(await this.router.navigateByUrl('/'))) return;
        this.group.set(group);
        this.query.set('');
        this.workspaceOpen.set(false);
    }

    async showWorkspace() {
        if (this.example() && !(await this.router.navigateByUrl('/'))) return;
        this.workspaceOpen.set(true);
    }

    openFeature(item: Feature) {
        void this.router.navigateByUrl(item.route);
    }

    switchTo(mode: Experience) {
        if (this.mode() === mode) return;
        const document = this.root.ownerDocument;
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.mode.set(mode);
            return;
        }
        document.startViewTransition(() => {
            this.mode.set(mode);
            this.root.dataset.experience = mode;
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
        this.toast.show(`${item.name} ${removing ? 'removed from saved' : 'saved'}`);
    }

    saveSelection() {
        this.saved.update((items) => [...new Set([...items, ...this.selection()])]);
        this.toast.show(`${this.selection().length} saved`);
        this.selection.set([]);
    }

    async openDocument(item: Feature) {
        if (this.example() && !(await this.router.navigateByUrl('/'))) return;
        const stack = tabStacks(this.workspace()).find((node) => node.tabs.some((tab) => tab.id === item.name));
        this.pane.set(stack?.id ?? 'reading');
        this.workspace.update((layout) =>
            updateLayout(layout, stack?.id ?? 'reading', (node) =>
                node.kind === 'tabs'
                    ? {
                          ...node,
                          active: item.name,
                          tabs: stack ? node.tabs : [...node.tabs, { id: item.name, title: item.name }],
                      }
                    : node,
            ),
        );
        this.selected.set(null);
        this.workspaceOpen.set(true);
    }

    resetTable() {
        this.compact.set(true);
        this.columns.set({});
        this.sizes.set({});
        this.sorting.set([]);
    }

    resetLayout() {
        this.pane.set('reading');
        this.workspace.set(initialWorkspace());
    }
}
