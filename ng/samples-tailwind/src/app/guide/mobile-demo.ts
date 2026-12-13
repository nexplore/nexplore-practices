import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
    NavigationCore,
    PuiIconComponent,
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
    PuiButtonDirective,
} from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-mobile-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiIconComponent,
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
        PuiButtonDirective,
    ],
    host: { class: 'grid min-w-0 gap-control-padding-x' },
    template: `
        @switch (path) {
            @case ('swipe-actions') {
                <div class="grid max-w-lg gap-3">
                <div
                    puiSwipeActions
                    [leading]="saveAction()"
                    [trailing]="archiveAction()"
                    [fullSwipe]="true"
                    class="flex items-center justify-between gap-stack-gap rounded-surface-md bg-muted p-control-padding-x"
                >
                    <div class="flex min-w-0 items-center gap-3">
                        <pui-icon class="text-primary" name="file" />
                        <div>Component guide
                            <div class="text-sm text-muted-foreground" role="status">
                                {{ archived() ? 'Archived' : 'Inbox' }}{{ saved() ? ' · Saved' : '' }}
                            </div>
                        </div>
                    </div>
                    <pui-swipe-action />
                </div>
                <div class="flex justify-between gap-2 text-sm text-muted-foreground">
                    <span>← {{ archiveAction()[0].label }}</span><span>{{ saveAction()[0].label }} →</span>
                </div>
                </div>
            }
            @case ('pull-to-refresh') {
                <div class="grid max-h-64 gap-control-padding-x overflow-auto" (puiPullToRefresh)="refresh()">
                    <pui-refresh-indicator />
                    <p role="status">
                        {{ refreshes() ? 'Refreshed ' + refreshes() + ' times' : 'Pull down to refresh' }}
                    </p>
                    @for (item of destinations; track item.label) {
                        <p class="py-3">{{ item.label }}</p>
                    }
                </div>
            }
            @case ('virtual-list') {
                <pui-virtual-list [items]="rows()" [group]="section"
                    ><ng-template let-row>Row {{ row }}</ng-template></pui-virtual-list
                >
            }
            @case ('snap-points') {
                <button puiButton (click)="sheet.open.set(true)">Open resizable sheet</button>
                <pui-sheet #sheet side="bottom" titleKey="Snap points" [snapPoints]="['40%', '90%']">
                    <h2 slot="title" class="m-0">Snap points</h2>
                    <p>Drag the handle or use the arrow keys to resize the sheet.</p>
                    <button slot="actions" puiButton (click)="sheet.snapIndex.set(sheet.snapIndex() ? 0 : 1)">
                        {{ sheet.snapIndex() ? 'Shrink' : 'Expand' }}
                    </button>
                </pui-sheet>
            }
            @case ('mobile-shell') {
                <pui-mobile-shell class="[--mobile-shell-height:24rem]"
                    ><span puiTopBar>{{ current() }}</span>
                    <div class="grid gap-control-padding-x p-control-padding-x">
                        @for (item of destinations; track item.label) {
                            <button puiButton (click)="item.action()">{{ item.label }}</button>
                        }
                    </div>
                    <pui-bottom-nav [core]="nav" />
                </pui-mobile-shell>
            }
            @case ('bottom-navigation') {
                <p role="status">{{ current() }}</p>
                <pui-bottom-nav [core]="nav" />
            }
            @case ('action-bar') {
                <p>Component guide</p>
                <pui-action-bar
                    ><button puiButton (click)="toggleSave()">
                        {{ saved() ? 'Remove from saved' : 'Save' }}
                    </button></pui-action-bar
                >
            }
            @case ('master-and-detail') {
                <pui-split-shell #split
                    ><div puiSplitMaster class="grid gap-stack-gap">
                        @for (item of destinations; track item.label) {
                            <button puiButton (click)="item.action(); split.detail.set(true)">{{ item.label }}</button>
                        }
                    </div>
                    <h2>{{ current() }}</h2>
                    <p>{{ details() }}</p></pui-split-shell
                >
            }
        }
    `,
})
export class MobileDemo {
    readonly preview = input<string>();
    private readonly _route = inject(ActivatedRoute);
    get path() {
        return this.preview() ?? this._route.snapshot.routeConfig?.path;
    }
    readonly archived = signal(false);
    readonly saved = signal(false);
    readonly refreshes = signal(0);
    readonly current = signal('Inbox');
    readonly destinations = ['Home', 'Inbox', 'Files', 'Calendar', 'Settings', 'Help'].map((label, index) => ({
        label,
        id: label,
        icon: ['home', 'download', 'file', 'calendar', 'edit', 'info'][index],
        action: () => {
            this.current.set(label);
            this.nav.url.set(label);
        },
    }));
    readonly nav = new NavigationCore(this.destinations);
    readonly details = computed(() =>
        this.current() === 'Inbox' ? 'Component guide' : 'No items in ' + this.current(),
    );
    readonly rows = computed(() => Array.from({ length: this.preview() ? 100 : 5000 }, (_, index) => index + 1));
    readonly section = (row: number) => `Section ${Math.ceil(row / 50)}`;
    readonly saveAction = computed(() => [{ label: this.saved() ? 'Unsave' : 'Save', run: () => this.toggleSave() }]);
    readonly archiveAction = computed(() => [
        { label: this.archived() ? 'Restore' : 'Archive', run: () => this.archived.update((value) => !value) },
    ]);
    toggleSave() {
        this.saved.update((value) => !value);
    }
    refresh() {
        this.refreshes.update((count) => count + 1);
    }
}
