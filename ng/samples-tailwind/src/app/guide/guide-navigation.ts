import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
    PuiIconComponent,
    PuiNavGroupComponent,
    PuiNavListDirective,
    PuiSheetComponent,
} from '@nexplore/practices-ui-tailwind';
import { Feature, features } from './features';

@Component({
    selector: 'app-guide-navigation',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormField,
        NgTemplateOutlet,
        RouterLink,
        PuiIconComponent,
        PuiNavGroupComponent,
        PuiNavListDirective,
        PuiSheetComponent,
    ],
    template: `
        <button
            aria-label="Browse collections"
            aria-haspopup="dialog"
            [attr.aria-expanded]="open()"
            (click)="open.set(true)"
        >
            <pui-icon name="menu" />
        </button>
        <pui-sheet side="start" titleKey="Browse collections" [(open)]="open">
            <h2><button routerLink="/" (click)="open.set(false); home.emit()">Field guide</button></h2>
            <nav puiNavList aria-label="Feature navigation">
                <input type="search" aria-label="Find a feature" placeholder="Find a feature" [formField]="search" />
                <pui-nav-group [open]="true" [hidden]="!!term()">
                    <span puiNavHeading>Collections</span>
                    @for (section of sections; track section.name) {
                        <pui-nav-group [open]="section.name === 'Data'">
                            <span puiNavHeading>{{ section.name }}</span>
                            <small puiNavHeading>{{ section.items.length }}</small>
                            <ng-container *ngTemplateOutlet="rows; context: { $implicit: section.items }" />
                        </pui-nav-group>
                    }
                </pui-nav-group>
                @if (term()) {
                    @for (section of matches(); track section.name) {
                        <h3>{{ section.name }}</h3>
                        <ng-container *ngTemplateOutlet="rows; context: { $implicit: section.items }" />
                    } @empty {
                        <p role="status">No matching features.</p>
                    }
                }
                <ng-template #rows let-items>
                    @for (item of items; track item.name) {
                        <div puiNavRow>
                            <button puiNavItem (click)="open.set(false); chosen.emit(item)">
                                {{ item.name }}
                            </button>
                            <button
                                [attr.aria-label]="'Save ' + item.name"
                                [attr.aria-pressed]="saved().includes(item)"
                                (click)="bookmark.emit(item)"
                            >
                                <pui-icon [name]="saved().includes(item) ? 'bookmarked' : 'bookmark'" />
                            </button>
                        </div>
                    }
                </ng-template>
                <a puiNavItem routerLink="/examples" (click)="open.set(false); home.emit()">All examples</a>
            </nav>
        </pui-sheet>
    `,
    styles: `
        :host {
            --container-compact: 23rem;
        }
        :host > button,
        button[aria-pressed] {
            display: grid;
            place-items: center;
            width: var(--size-touch-min);
            min-height: var(--size-touch-min);
            border-radius: var(--button-radius);
        }
        button:not([puiNavItem]):hover {
            background: var(--muted);
        }
        button[aria-pressed],
        small {
            color: var(--muted-foreground);
            margin-inline-start: auto;
        }
        button[aria-pressed='true'] {
            color: var(--primary);
        }
        h2 {
            margin-block: -2.75rem 1.5rem;
            font-size: 1.25rem;
            font-weight: 600;
            width: fit-content;
        }
        input {
            width: 100%;
            padding: 0.65rem 0.8rem;
            margin-bottom: 0.75rem;
            background: var(--muted);
            border-radius: var(--button-radius);
        }
        a {
            margin-block-start: 0.75rem;
            color: var(--primary);
        }
    `,
})
export class GuideNavigationComponent {
    readonly open = signal(false);
    readonly saved = input.required<readonly Feature[]>();
    readonly chosen = output<Feature>();
    readonly home = output<void>();
    readonly bookmark = output<Feature>();
    readonly query = signal('');
    readonly search = form(this.query);
    readonly term = computed(() => this.query().trim().toLowerCase());
    readonly sections = Array.from(new Set(features.map((item) => item.group)), (name) => ({
        name,
        items: features.filter((item) => item.group === name),
    }));
    readonly matches = computed(() =>
        this.sections
            .map(({ name, items }) => ({
                name,
                items: items.filter((item) => `${name} ${item.name}`.toLowerCase().includes(this.term())),
            }))
            .filter((section) => section.items.length),
    );
}
