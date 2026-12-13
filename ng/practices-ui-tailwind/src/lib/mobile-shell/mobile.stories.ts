import { signal } from '@angular/core';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiMobileShellComponent } from './mobile-shell';
import { PuiBottomNavComponent } from '../bottom-nav/bottom-nav';
import { NavigationCore } from '../navigation-core/navigation-core';
import { PuiActionBarComponent } from '../action-bar/action-bar';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiSplitShellComponent } from '../split-shell/split-shell';
import {
    PuiPullToRefreshDirective,
    PuiRefreshIndicatorComponent,
    PuiSwipeActionsDirective,
    PuiSwipeActionComponent,
} from '../gestures/gestures';
import { PuiVirtualListComponent } from '../virtual-list/virtual-list';
export default {
    title: 'PUI/Mobile',
    decorators: [
        moduleMetadata({
            imports: [
                PuiMobileShellComponent,
                PuiBottomNavComponent,
                PuiActionBarComponent,
                PuiSheetComponent,
                PuiSplitShellComponent,
                PuiPullToRefreshDirective,
                PuiRefreshIndicatorComponent,
                PuiSwipeActionsDirective,
                PuiSwipeActionComponent,
                PuiVirtualListComponent,
            ],
        }),
    ],
} satisfies Meta;
function story(template: string): StoryObj {
    return {
        render: () => {
            const status = signal('Inbox');
            const nav = new NavigationCore(
                ['Home', 'Inbox', 'Files', 'Calendar', 'Settings', 'Help'].map((label, index) => ({
                    icon: ['home', 'download', 'file', 'calendar', 'edit', 'info'][index],
                    id: label,
                    label,
                    action: () => status.set(label),
                })),
            );
            nav.url.set(status());
            return {
                template,
                props: {
                    status,
                    actions: [{ label: 'Archive', run: () => status.set('Archived') }],
                    nav,
                    rows: Array.from({ length: 5000 }, (_, index) => index + 1),
                    section: (row: number) => `Section ${Math.ceil(row / 50)}`,
                },
            };
        },
    };
}
const inbox = `<article class="story-page"><h2>Component guide</h2>@for(item of ['Navigation and shells','Mobile layouts','Desktop workspace','Data tables'];track item){<div class="story-row">{{item}}<small>Guide</small></div>}</article>`;
export const MobileShell = story(
    `<pui-mobile-shell><span puiTopBar>{{status()}}</span>${inbox}<pui-bottom-nav [core]="nav"/></pui-mobile-shell>`,
);
export const BottomNavigation = story('<h2>{{status()}}</h2><pui-bottom-nav [core]="nav"/>');
export const AdaptiveSheet = story(
    `<button (click)="sheet.open.set(true)">Open guide</button>
     <pui-sheet #sheet side="auto" titleKey="Component guide" [snapPoints]="['60%','90%']">
         <h2 slot="title">Component guide</h2>
         <p>{{sheet.resolvedSide()}} · {{sheet.interaction()}}</p>
         <button slot="actions" (click)="sheet.open.set(false)">Done</button>
     </pui-sheet>`,
);
export const SnapPoints = story(
    `<button (click)="sheet.open.set(true)">Open guide</button><pui-sheet #sheet side="bottom" [snapPoints]="['40%','90%']">${inbox}</pui-sheet>`,
);
export const MasterDetail = story(
    `<pui-split-shell #split><div puiSplitMaster>@for(folder of ['Inbox','Archive','Drafts'];track folder){<button class="story-row w-full" (click)="status.set(folder); split.detail.set(true)">{{folder}}</button>}</div><h2>{{status()}}</h2>@if(status()==='Inbox'){${inbox}}@else{No guides in this folder.}</pui-split-shell>`,
);
export const ActionBar = story(
    `<h2>Component guide</h2><p>Save the current guide to your inbox.</p><pui-action-bar>{{status()}}<button class="bg-primary text-primary-foreground rounded-button px-4 py-2" (click)="status.set('Saved')">Save</button></pui-action-bar>`,
);
export const Refresh = story(
    `<div (puiPullToRefresh)="status.set('Refreshed')"><pui-refresh-indicator/>{{status()}}${inbox}</div>`,
);
export const SwipeActions = story(
    '<div class="story-row" puiSwipeActions [leading]="actions" [fullSwipe]="true"><div>Component guide<small>{{status()}}</small></div><pui-swipe-action/></div>',
);
export const VirtualList = story(
    '<pui-virtual-list [items]="rows" [group]="section"><ng-template let-row>Row {{row}}</ng-template></pui-virtual-list>',
);
