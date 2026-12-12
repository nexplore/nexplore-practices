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
            return {
                template,
                props: {
                    status,
                    actions: [{ label: 'Archive', run: () => status.set('Archived') }],
                    nav: new NavigationCore(
                        ['Home', 'Inbox', 'Files', 'People', 'Settings', 'Help'].map((label) => ({
                            id: label,
                            label,
                            action: () => status.set(label),
                        })),
                    ),
                    rows: Array.from({ length: 5000 }, (_, index) => index + 1),
                    section: (row: number) => `Section ${Math.ceil(row / 50)}`,
                },
            };
        },
    };
}
export const MobileShell = story(
    '<pui-mobile-shell><span puiTopBar>{{status()}}</span>Content<pui-bottom-nav [core]="nav"/></pui-mobile-shell>',
);
export const BottomNavigation = story('<pui-bottom-nav [core]="nav"/>{{status()}}');
export const SnapPoints = story(
    `<button (click)="sheet.open.set(true)">Open</button><pui-sheet #sheet side="bottom" [snapPoints]="['40%','90%']">Details</pui-sheet>`,
);
export const MasterDetail = story(
    '<pui-split-shell #split><button puiSplitMaster (click)="split.detail.set(true)">Inbox</button>Messages</pui-split-shell>',
);
export const ActionBar = story(
    `<pui-action-bar><button (click)="status.set('Saved')">Save</button></pui-action-bar>{{status()}}`,
);
export const Refresh = story(
    `<div (puiPullToRefresh)="status.set('Refreshed')"><pui-refresh-indicator/>{{status()}}</div>`,
);
export const SwipeActions = story(
    '<div puiSwipeActions [leading]="actions" [fullSwipe]="true">{{status()}} <pui-swipe-action/></div>',
);
export const VirtualList = story(
    '<pui-virtual-list [items]="rows" [group]="section"><ng-template let-row>Row {{row}}</ng-template></pui-virtual-list>',
);
