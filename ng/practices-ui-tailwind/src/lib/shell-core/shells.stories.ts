import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { NavigationCore } from '../navigation-core/navigation-core';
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
import { PuiMenubarComponent } from '../menubar/menubar';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiTocComponent, PuiScrollSpyDirective } from '../toc/toc';
import { PuiToasterComponent } from '../toaster/toaster';
export default {
    title: 'PUI/Primary shells',
    decorators: [
        moduleMetadata({
            imports: [
                PuiSidebarShellComponent,
                PuiSidebarComponent,
                PuiTopnavShellComponent,
                PuiDocsShellComponent,
                PuiWizardShellComponent,
                PuiNavTreeComponent,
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
                nav: new NavigationCore([
                    { id: 'home', icon: 'home', label: 'Home', href: '#home' },
                    {
                        id: 'docs',
                        label: 'Guide',
                        icon: 'file',
                        children: [{ id: 'read', label: 'Read', href: '#read' }],
                    },
                ]),
                steps: new StepperCore([{ label: 'Details' }, { label: 'Review' }]),
            },
        }),
    };
}
export const NavTree = story('<pui-nav-tree [core]="nav"/>');
export const Menubar = story('<pui-menubar [core]="nav"/>');
const sidebar = (variant: string) =>
    story(
        `<pui-sidebar-shell><button puiTopBar puiShellToggle="start">Navigation</button><pui-sidebar variant="${variant}"><pui-nav-tree [core]="nav"/></pui-sidebar>Content</pui-sidebar-shell>`,
    );
export const Fixed = sidebar('fixed');
export const Collapsible = sidebar('collapsible');
export const Rail = sidebar('rail');
export const Floating = sidebar('floating');
export const Inset = sidebar('inset');
export const Dual = story(
    '<pui-sidebar-shell><button puiTopBar puiShellToggle="end">Inspector</button><pui-sidebar>Navigation</pui-sidebar>Document<pui-sidebar side="end">Inspector</pui-sidebar></pui-sidebar-shell>',
);
export const Topnav = story('<pui-topnav-shell><pui-menubar [core]="nav"/>Content</pui-topnav-shell>');
export const DocsAndScrollSpy = story(
    '<pui-docs-shell><pui-sidebar><pui-nav-tree [core]="nav"/></pui-sidebar><article puiScrollSpy #spy="puiScrollSpy"><h2 id="home">Home</h2><h3 id="read">Read</h3></article><pui-toc [spy]="spy"/></pui-docs-shell>',
);
export const Wizard = story('<pui-wizard-shell [core]="steps">{{steps.steps[steps.index()].label}}</pui-wizard-shell>');
export const Sheets = story(
    `@for(side of ['start','end','top','bottom'];track side){<button (click)="sheet.open.set(true)">{{side}}</button><pui-sheet #sheet [side]="side">Content</pui-sheet>}`,
);
export const Toasts = story(`<button (click)="stack.service.show('Saved')">Save</button><pui-toaster #stack/>`);
export const Regions = story(
    `<div puiShellResponsive><button puiShellToggle="start">Toggle</button><aside puiShellRegion="start"><button puiShellCollapse="start">Close</button></aside><span [puiShellBreakpoint]="['compact']">Compact</span></div>`,
);
