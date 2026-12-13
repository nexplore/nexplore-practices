import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import { timer } from 'rxjs';
import {
    PUI_TABLE,
    PuiBreadcrumbComponent,
    PuiButtonDirective,
    PuiClickCommandDirective,
    PuiExpansionPanelComponent,
    PuiFeedbackTriggerDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiModalService,
    PuiTabsComponent,
    PuiTimelineComponent,
    PuiTimelineItemComponent,
    PuiToastComponent,
} from '@nexplore/practices-ui-tailwind';
import { AppModalComponent } from '../practices-ui-tailwind-samples/popups/modal.component';
import { SidePanelExampleComponent } from '../practices-ui-tailwind-samples/side-panel/side-panel.component';
import { TablesInfiniteScrollingComponent } from '../practices-ui-tailwind-samples/tables-infinite-scrolling/tables-infinite-scrolling.component';
import { ControlsDemo } from './controls-demo';
import { DesktopDemo } from './desktop-demo';
import { LayoutDemo } from './layout-demo';
import { MobileDemo } from './mobile-demo';
import { NavigationDemo } from './navigation-demo';
import { Feature } from './features';

@Component({
    selector: 'app-comparison-preview',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0', '[attr.data-preview]': 'path()' },
    styles: `
        :host([data-preview='mobile-shell']) {
            inline-size: min(100%, 24rem);
            margin-inline: auto;
            zoom: 0.38;
        }
        @supports (zoom: calc(100cqi / 1rem)) {
            :host([data-preview='sidebar-shell']),
            :host([data-preview='top-navigation']),
            :host([data-preview='two-column-navigation']),
            :host([data-preview='workspace']),
            :host([data-preview='master-and-detail']),
            :host([data-preview='pane-group']),
            :host([data-preview='documentation-shell']),
            :host([data-preview='table-of-contents']) {
                zoom: min(1, calc(100cqi / var(--preview-width, 52rem)));
            }
            :host([data-preview='workspace']),
            :host([data-preview='master-and-detail']),
            :host([data-preview='pane-group']),
            :host([data-preview='two-column-navigation']) {
                --preview-width: 60rem;
            }
            :host([data-preview='documentation-shell']),
            :host([data-preview='table-of-contents']) {
                --preview-width: 76rem;
            }
        }
    `,
    imports: [
        ControlsDemo,
        DesktopDemo,
        LayoutDemo,
        MobileDemo,
        NavigationDemo,
        PUI_TABLE,
        PuiButtonDirective,
        PuiTabsComponent,
        PuiExpansionPanelComponent,
        PuiTimelineComponent,
        PuiTimelineItemComponent,
        PuiToastComponent,
        PuiBreadcrumbComponent,
        PuiFeedbackTriggerDirective,
        PuiClickCommandDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        FormField,
        SidePanelExampleComponent,
        TablesInfiniteScrollingComponent,
    ],
    template: `
        @switch (path()) {
            @case ('command-palette') {
                <button puiButton (click)="commands.emit()">Find a command</button>
            }
            @case ('keyboard-shortcuts') {
                <button puiButton (click)="shortcuts.emit()">Show shortcuts</button>
            }
            @case ('checkboxes') {
                <app-controls-demo preview="checkbox-group" />
            }
            @case ('radio-buttons') {
                <app-controls-demo preview="radio-button-group" />
            }
            @case ('tables') {
                <pui-table [data]="cities" caption="Cities">
                    <pui-column name="name" label="City" /><pui-column name="canton" label="Canton" />
                </pui-table>
            }
            @case ('grid-table') {
                <pui-grid-table [data]="cities" [rowId]="rowId" label="Cities">
                    <pui-row-layout areas="'name' 'canton'" columns="1fr" />
                    <pui-column name="name" label="City" /><pui-column name="canton" label="Canton" />
                </pui-grid-table>
            }
            @case ('tables-infinite-scrolling') {
                <app-tables-infinite-scrolling />
            }
            @case ('tabs') {
                <pui-tabs [items]="tabs" [(selectedItemId)]="tab" ariaLabel="Locations" />
                <p class="py-2">{{ tab() === 'cities' ? 'Bern, Thun, Lausanne' : 'Bern, Vaud' }}</p>
            }
            @case ('expansion-panels') {
                <pui-expansion-panel heading="Cities" [compact]="true">Bern, Thun, Lausanne</pui-expansion-panel>
            }
            @case ('typography') {
                <h4>Destinations</h4>
                <p>Compare cities by canton.</p>
            }
            @case ('timeline') {
                <pui-timeline
                    ><pui-timeline-item>Draft saved</pui-timeline-item
                    ><pui-timeline-item>Published</pui-timeline-item></pui-timeline
                >
            }
            @case ('buttons') {
                <button puiButton (click)="saved.set(!saved())">{{ saved() ? 'Undo save' : 'Save' }}</button>
            }
            @case ('feedback') {
                <button puiButton puiFeedbackTrigger>Give feedback</button>
            }
            @case ('toasts') {
                <pui-toast [closeable]="false">Changes saved</pui-toast>
            }
            @case ('popups') {
                <button puiButton (click)="openDialog()">Open dialog</button>
            }
            @case ('status-hub') {
                <button puiButton [clickCommand]="save">Save changes</button>
            }
            @case ('breadcrumb') {
                <pui-breadcrumb [items]="crumbs" />
            }
            @case ('sidepanel') {
                <app-side-panel />
            }
            @case ('form-elements')
            @case ('form-with-hide-invalid') {
                <pui-form-field
                    ><label puiLabel>City</label><input puiInput [formField]="fields.city"
                /></pui-form-field>
                @if (path() === 'form-elements') {
                    <p>Value: {{ fields.city().value() || 'Not set' }}</p>
                }
            }
            @default {
                @switch (item().demo) {
                    @case ('controls') {
                        <app-controls-demo [preview]="path()" />
                    }
                    @case ('layout') {
                        <app-layout-demo [preview]="path()" />
                    }
                    @case ('navigation') {
                        <app-navigation-demo [preview]="path()" />
                    }
                    @case ('mobile') {
                        <app-mobile-demo [preview]="path()" />
                    }
                    @case ('desktop') {
                        <app-desktop-demo [preview]="path()" />
                    }
                }
            }
        }
    `,
})
export class ComparisonPreview {
    readonly item = input.required<Feature>();
    readonly commands = output<void>();
    readonly shortcuts = output<void>();
    readonly path = computed(() => this.item().route.slice(1));
    readonly saved = signal(false);
    readonly tab = signal('cities');
    readonly tabs = [
        { id: 'cities', label: 'Cities' },
        { id: 'cantons', label: 'Cantons' },
    ];
    readonly crumbs = [
        { label: 'Guide', routerLink: '/' },
        { label: 'Navigation', active: true },
    ];
    readonly cities = [
        { name: 'Bern', canton: 'BE' },
        { name: 'Thun', canton: 'BE' },
        { name: 'Lausanne', canton: 'VD' },
    ];
    readonly rowId = (city: { name: string }) => city.name;
    readonly fields = form(signal({ city: '' }), (path) => required(path.city));
    readonly save = command.action(() => timer(1200), { status: { successMessage: 'Changes saved' } });
    private readonly _modal = inject(PuiModalService);
    openDialog() {
        this._modal.open(AppModalComponent, { data: { name: 'Guide' } });
    }
}
