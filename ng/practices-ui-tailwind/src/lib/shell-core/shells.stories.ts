import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { NavigationCore } from '../navigation-core/navigation-core';
import { PuiIconComponent } from '../icons/icon.component';
import {
    PuiShellToggleDirective,
    PuiShellCollapseDirective,
    PuiShellBreakpointDirective,
    PuiShellRegionDirective,
    PuiShellResponsiveDirective,
} from './shell-core';
import { PuiSidebarShellComponent } from '../sidebar-shell/sidebar-shell';
import { PuiSidebarComponent } from '../sidebar/sidebar';
import { PuiTopnavShellComponent } from '../topnav-shell/topnav-shell';
import { PuiDocsShellComponent } from '../docs-shell/docs-shell';
import { PuiWizardShellComponent, StepperCore } from '../wizard-shell/wizard-shell';
import { PuiNavTreeComponent } from '../nav-tree/nav-tree';
import { PuiNavGroupComponent, PuiNavListDirective } from '../nav-tree/nav-list';
import { PuiMenubarComponent } from '../menubar/menubar';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiTocComponent, PuiScrollSpyDirective } from '../toc/toc';
import { PuiToasterComponent } from '../toaster/toaster';
export default {
    title: 'PUI/Primary shells',
    decorators: [
        moduleMetadata({
            imports: [
                PuiIconComponent,
                PuiSidebarShellComponent,
                PuiSidebarComponent,
                PuiTopnavShellComponent,
                PuiDocsShellComponent,
                PuiWizardShellComponent,
                PuiNavTreeComponent,
                PuiNavListDirective,
                PuiNavGroupComponent,
                PuiMenubarComponent,
                PuiSheetComponent,
                PuiTocComponent,
                PuiScrollSpyDirective,
                PuiToasterComponent,
                PuiShellToggleDirective,
                PuiShellCollapseDirective,
                PuiShellBreakpointDirective,
                PuiShellRegionDirective,
                PuiShellResponsiveDirective,
            ],
        }),
    ],
} satisfies Meta;
function story(template: string): StoryObj {
    return {
        render: () => ({
            template,
            props: {
                done: false,
                nav: new NavigationCore(
                    [
                        { id: 'home', icon: 'home', label: 'Overview' },
                        {
                            id: 'docs',
                            label: 'Guide',
                            icon: 'file',
                            children: [
                                { id: 'read', label: 'Navigation' },
                                { id: 'forms', label: 'Signal Forms' },
                            ],
                        },
                        { id: 'tables', icon: 'resize-handle', label: 'Data tables' },
                        { id: 'help', icon: 'info', label: 'Help' },
                    ],
                    { expanded: ['docs'] }
                ),
                steps: new StepperCore([{ label: 'Details' }, { label: 'Review' }]),
            },
        }),
    };
}
export const NavTree = story('<pui-nav-tree [core]="nav"/>');
export const NestedSidebar = story(`
    <pui-sidebar-shell>
        <strong puiTopBar>Field guide</strong>
        <pui-sidebar>
            <nav puiNavList aria-label="Field guide">
                <pui-nav-group [open]="true">
                    <span puiNavHeading>Collections</span>
                        <pui-nav-group [open]="true">
                            <span puiNavHeading>Data</span>
                                <div puiNavRow>
                                    <a puiNavItem href="#grid">Grid table</a>
                                    <button aria-label="Save Grid table" [attr.aria-pressed]="done" (click)="done = !done">{{ done ? 'Saved' : 'Save' }}</button>
                                </div>
                                <a puiNavItem href="#native">Native table</a>
                        </pui-nav-group>
                        <a puiNavItem href="#forms">Signal Forms</a>
                </pui-nav-group>
            </nav>
        </pui-sidebar>
        <article class="story-page"><h2 id="grid">Grid table</h2><p>Turn rows into cards on small screens.</p>
            <h2 id="native">Native table</h2><p>Sort, pin and resize columns.</p>
            <h2 id="forms">Signal Forms</h2><p>Show field errors and required labels.</p></article>
    </pui-sidebar-shell>`);
export const Menubar = story('<pui-menubar [core]="nav"/>');
const overview = `<article class="story-page"><h2>{{nav.url() || 'Overview'}}</h2>
    <div class="story-row"><div>Primary shells<small>Navigation, sidebars and guided steps</small></div>14 stories</div>
    <div class="story-row"><div>Mobile<small>Gestures and compact layouts</small></div>8 stories</div>
    <div class="story-row"><div>Desktop<small>Workspaces and commands</small></div>10 stories</div></article>`;
const sidebar = (variant: string) =>
    story(
        `<pui-sidebar-shell><strong puiTopBar>Component guide</strong>${variant === 'fixed' ? '' : "<button puiTopBar puiShellToggle=\"start\" [puiShellBreakpoint]=\"['medium','expanded','wide']\">Navigation</button>"}<pui-sidebar variant="${variant}"><pui-nav-tree [core]="nav"/></pui-sidebar>${overview}</pui-sidebar-shell>`
    );
export const Fixed = sidebar('fixed');
export const Collapsible = sidebar('collapsible');
export const Rail = sidebar('rail');
export const Floating = sidebar('floating');
export const Inset = sidebar('inset');
export const Dual = story(
    `<pui-sidebar-shell><strong puiTopBar>Component guide</strong><button puiTopBar puiShellToggle="end">Inspector</button><pui-sidebar><pui-nav-tree [core]="nav"/></pui-sidebar>${overview}<pui-sidebar side="end"><h3>Layout</h3><p>Two sidebars with independent drawers on small screens.</p></pui-sidebar></pui-sidebar-shell>`
);
export const Topnav = story(
    `<pui-topnav-shell #shell><pui-menubar [core]="nav" [vertical]="shell.core.compact()"/>${overview}</pui-topnav-shell>`
);
export const DocsAndScrollSpy = story(
    '<pui-docs-shell><pui-sidebar><pui-nav-tree [core]="nav"/></pui-sidebar><article class="story-page" puiScrollSpy #spy="puiScrollSpy"><h2 id="home">Navigation</h2><p>One navigation tree can power a sidebar, a menu bar and bottom navigation.</p><h3 id="read">Compact layouts</h3><p>The sidebar opens in a sheet when the shell is narrower than 37.5rem.</p></article><pui-toc [spy]="spy"/></pui-docs-shell>'
);
export const Wizard = story(`<pui-wizard-shell [core]="steps" (finished)="done=true">
    <h2>{{done ? 'Ready' : steps.steps[steps.index()].label}}</h2>
    <p>{{steps.index() ? 'Review the selected layout before finishing.' : 'Choose the starting layout for your guide.'}}</p>
    <label>Layout <span class="pui-select-trigger">
        <select [disabled]="steps.index() > 0"><option>Sidebar</option><option>Top navigation</option></select>
        <pui-icon name="chevron-down" />
    </span></label>
</pui-wizard-shell>`);
export const Sheets = story(
    `@for(side of ['start','end','top','bottom'];track side){<button (click)="sheet.open.set(true)">{{side}}</button><pui-sheet #sheet [side]="side">${overview}</pui-sheet>}`
);
export const Toasts = story(`<button (click)="stack.service.show('Saved')">Save</button><pui-toaster #stack/>`);
export const Regions = story(
    `<div puiShellResponsive><div class="story-row"><button puiShellToggle="start">Toggle navigation</button><span [puiShellBreakpoint]="['compact']">Compact</span></div><aside puiShellRegion="start"><pui-nav-tree [core]="nav"/><button puiShellCollapse="start">Close navigation</button></aside>${overview}</div>`
);
