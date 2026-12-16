import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
    NavigationCore,
    PuiBadgeComponent,
    PuiBottomNavComponent,
    PuiIconComponent,
    PuiMenubarComponent,
    PuiMobileShellComponent,
    PuiNavTreeComponent,
    PuiShellBreakpointDirective,
    PuiShellToggleDirective,
    PuiSidebarComponent,
    PuiSidebarShellComponent,
    PuiTopnavShellComponent,
} from '@nexplore/practices-ui-tailwind';

const sections = [
    {
        label: 'Inbox',
        icon: 'download',
        entries: [
            [
                'Parking permit approved',
                'Parking office',
                'Your permit is ready in Files. It is linked to your licence plate.',
            ],
            ['Passport appointment', 'Resident services', 'Bring your current passport to counter 3 at City Hall.'],
            ['Address updated', 'Registry office', 'Your new address is now on your residence certificate.'],
            ['Recycling collection', 'Public works', 'Paper collection moves from Monday to Tuesday next week.'],
        ],
    },
    {
        label: 'Requests',
        icon: 'edit',
        entries: [
            ['Street light repair', 'In review', 'Public works has received your report for Market Street.'],
            ['Parking permit', 'Approved', 'Your permit covers the central parking zone.'],
            ['Change of address', 'Complete', 'The registry office has updated your household record.'],
        ],
    },
    {
        label: 'Files',
        icon: 'file',
        entries: [
            ['Parking permit', 'PDF · 84 KB', 'Central zone · Resident permit'],
            ['Residence certificate', 'PDF · 126 KB', 'Issued by the registry office after your move.'],
            ['Fee receipt', 'PDF · 42 KB', 'Passport renewal · Paid in full'],
        ],
    },
    {
        label: 'Calendar',
        icon: 'calendar',
        entries: [
            ['Passport renewal', 'Tuesday · 09:30', 'City Hall · Counter 3'],
            ['Paper collection', 'Tuesday · 12:00', 'Leave bundled paper at the kerb before noon.'],
            ['Neighbourhood meeting', 'Thursday · 18:00', 'Community centre · Main hall'],
        ],
    },
];

@Component({
    selector: 'app-city-services-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        NgTemplateOutlet,
        PuiBadgeComponent,
        PuiBottomNavComponent,
        PuiIconComponent,
        PuiMenubarComponent,
        PuiMobileShellComponent,
        PuiNavTreeComponent,
        PuiShellBreakpointDirective,
        PuiShellToggleDirective,
        PuiSidebarComponent,
        PuiSidebarShellComponent,
        PuiTopnavShellComponent,
    ],
    host: { class: 'block min-w-0 overflow-clip rounded-surface-md bg-surface shadow-sm' },
    template: `
        <ng-template #content>
            <div class="bg-surface-subtle min-h-96 p-5">
                <div class="mb-4 flex items-center gap-3">
                    <strong class="text-2xl">{{ current().label }}</strong>
                    <pui-badge>{{ current().entries.length }}</pui-badge>
                </div>
                <div class="divide-border rounded-surface-md bg-surface divide-y">
                    @for (entry of current().entries; track entry[0]) {
                        <details
                            class="group"
                            #detail
                            [open]="expanded.has(entry)"
                            (toggle)="detail.open ? expanded.add(entry) : expanded.delete(entry)"
                        >
                            <summary class="hover:bg-muted flex cursor-pointer items-center gap-3 p-4">
                                <span
                                    class="rounded-surface-md bg-accent text-primary grid size-10 shrink-0 place-items-center"
                                >
                                    <pui-icon [name]="current().icon" />
                                </span>
                                <span class="grid flex-1">
                                    <strong>{{ entry[0] }}</strong>
                                    <span class="text-sm text-muted-foreground">{{ entry[1] }}</span>
                                </span>
                                <pui-icon name="chevron-down" class="group-open:rotate-180" />
                            </summary>
                            <p class="m-0 px-4 pb-4">{{ entry[2] }}</p>
                        </details>
                    }
                </div>
            </div>
        </ng-template>
        @switch (layout()) {
            @case ('sidebar') {
                <pui-sidebar-shell>
                    <button
                        puiTopBar
                        puiShellToggle="start"
                        aria-label="Toggle sidebar"
                        [puiShellBreakpoint]="['medium', 'expanded', 'wide']"
                    >
                        <pui-icon name="menu" />
                    </button>
                    <strong puiTopBar class="text-lg text-primary">City services</strong>
                    <pui-sidebar><pui-nav-tree [core]="nav" /></pui-sidebar>
                    <ng-container [ngTemplateOutlet]="content" />
                </pui-sidebar-shell>
            }
            @case ('top') {
                <pui-topnav-shell #shell>
                    <strong puiTopBar class="text-lg text-primary me-auto whitespace-nowrap p-4">City services</strong>
                    <pui-menubar [core]="nav" [vertical]="shell.core.compact()" />
                    <ng-container [ngTemplateOutlet]="content" />
                </pui-topnav-shell>
            }
            @case ('mobile') {
                <pui-mobile-shell class="[--mobile-shell-height:min(36rem,80dvh)]">
                    <span puiTopBar class="text-primary">City services</span>
                    <ng-container [ngTemplateOutlet]="content" />
                    <pui-bottom-nav [core]="nav" />
                </pui-mobile-shell>
            }
        }
    `,
})
export class CityServicesDemo {
    readonly layout = input.required<'sidebar' | 'top' | 'mobile'>();
    readonly routeParam = input<string>();
    private readonly router = inject(Router);
    private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);
    protected readonly expanded = new Set<string[]>();
    readonly nav = new NavigationCore(
        sections.map(({ label, icon }) => ({
            id: label,
            label,
            icon,
            action: () => {
                const key = this.routeParam();
                if (key) {
                    void this.router.navigate([], {
                        queryParams: { [key]: label === sections[0].label ? null : label.toLowerCase() },
                        queryParamsHandling: 'merge',
                    });
                }
            },
        }))
    );
    readonly current = computed(() => sections.find((section) => section.label === this.nav.url()) ?? sections[0]);

    constructor() {
        effect(() => {
            const key = this.routeParam();
            const service = key && this.params()?.get(key);
            this.nav.url.set(sections.find(({ label }) => label.toLowerCase() === service)?.label ?? sections[0].label);
        });
    }
}
