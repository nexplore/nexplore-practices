import { NgTemplateOutlet } from '@angular/common';
import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    signal,
    viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField } from '@angular/forms/signals';
import {
    PuiButtonDirective,
    PuiDialogViewportDirective,
    PuiSheetComponent,
    PuiWizardShellComponent,
    StepperCore,
} from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-wizard-demo',
    imports: [
        PuiWizardShellComponent,
        PuiButtonDirective,
        FormField,
        NgTemplateOutlet,
        PuiSheetComponent,
        PuiDialogViewportDirective,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block max-w-2xl' },
    template: `
        @if (done() && !host()) {
            <div class="gap-control-padding-x grid justify-items-start">
                <p role="status">Workspace ready · {{ settings().layout }} · {{ settings().density }}</p>
                <button puiButton (click)="done.set(false)">Edit workspace</button>
            </div>
        } @else {
            @if (!host()) {
                <ng-container *ngTemplateOutlet="setup" />
            }
        }
        @if (routeParam()) {
            <div class="text-sm mt-4 flex flex-wrap items-center gap-x-4">
                <span class="text-muted-foreground">Continue in</span>
                <button type="button" class="min-h-touch-min text-primary underline" (click)="place('dialog')">
                    Dialog
                </button>
                <button type="button" class="min-h-touch-min text-primary underline" (click)="place('drawer')">
                    Side drawer
                </button>
            </div>
            <dialog
                #dialog
                [puiDialogViewport]="host() === 'dialog'"
                aria-label="Workspace setup"
                (cancel)="$event.preventDefault(); place(null)"
            >
                <div class="flex items-center justify-between gap-2">
                    Workspace setup
                    <button class="min-h-touch-min text-sm text-primary" type="button" (click)="place(null)">
                        Close
                    </button>
                </div>
                @if (host() === 'dialog') {
                    <ng-container *ngTemplateOutlet="setup" />
                }
            </dialog>
            <pui-sheet
                side="end"
                [open]="host() === 'drawer'"
                titleKey="Workspace setup"
                (openChange)="!$event && place(null)"
            >
                <span slot="title">Workspace setup</span>
                @if (host() === 'drawer') {
                    <ng-container *ngTemplateOutlet="setup" />
                }
            </pui-sheet>
        }
        <ng-template #setup>
            <pui-wizard-shell
                #wizard
                [core]="steps"
                [embedded]="!!host()"
                [routeParam]="routeParam()"
                finishLabel="Apply layout"
                (finished)="finish()"
            >
                @if (steps.index() < 2) {
                    @let layout = steps.index() === 0;
                    <fieldset>
                        <legend>{{ layout ? 'Where should navigation go?' : 'How much space between rows?' }}</legend>
                        @if (!layout) {
                            <p class="text-sm text-muted-foreground mb-3">Optional. Skip to use relaxed spacing.</p>
                        }
                        <div class="choices">
                            @for (choice of layout ? layouts : densities; track choice.name) {
                                <label>
                                    <span class="preview" aria-hidden="true">
                                        <span
                                            class="page"
                                            [class.top]="(layout ? choice.name : settings().layout) === 'Top bar'"
                                            [class.dense]="!layout && choice.name === 'Compact'"
                                        >
                                            <span></span><span></span>
                                        </span>
                                    </span>
                                    <span class="flex items-center gap-2 font-medium">
                                        <input
                                            type="radio"
                                            [formField]="layout ? fields.layout : fields.density"
                                            [value]="choice.name"
                                        />
                                        {{ choice.name }}
                                    </span>
                                    <span class="text-sm text-muted-foreground">{{ choice.help }}</span>
                                </label>
                            }
                        </div>
                    </fieldset>
                } @else {
                    <h2>Review your workspace</h2>
                    @for (value of [settings().layout, settings().density]; track $index) {
                        <div class="flex flex-wrap items-center justify-between gap-2 py-2">
                            <div>
                                <span class="text-sm text-muted-foreground block">{{
                                    steps.steps[$index].label
                                }}</span>{{ value }}
                            </div>
                            <button
                                class="min-h-touch-min text-primary underline"
                                (click)="wizard.go($index)"
                                [attr.aria-label]="'Edit ' + steps.steps[$index].label"
                            >
                                Edit
                            </button>
                        </div>
                    }
                }
            </pui-wizard-shell>
        </ng-template>
    `,
    styles: `
        dialog {
            width: min(38rem, 94vw);
            max-width: 100%;
            height: min(38rem, 92dvh);
            margin: auto;
            padding: 1rem;
            background: var(--surface);
            color: var(--foreground);
            border-radius: var(--radius-size-surface-lg);
            box-shadow: var(--elevation-overlay);
        }
        fieldset {
            min-inline-size: 0;
        }
        dialog[open] {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            inset-block-start: var(--pui-visible-top, 0px);
            inset-block-end: calc(100% - var(--pui-visible-height, 100dvh) - var(--pui-visible-top, 0px));
            height: min(38rem, calc(var(--pui-visible-height, 100dvh) * 0.92));
        }
        dialog::backdrop {
            background: color-mix(in srgb, var(--primitive-neutral-950) 42%, transparent);
            backdrop-filter: blur(3px);
        }
        legend,
        h2 {
            margin: 0 0 1rem;
            font-size: 1.2rem;
            font-weight: 600;
            line-height: 1.35;
        }
        .choices {
            display: grid;
            gap: 0.875rem;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
        }
        label {
            display: grid;
            align-content: start;
            gap: 0.4rem;
            padding: 0.875rem;
            border: 1px solid var(--border);
            border-radius: var(--radius-size-surface-md);
            cursor: pointer;
        }
        label:hover {
            background: var(--surface-subtle);
        }
        label:has(:checked) {
            border-color: var(--primary);
            box-shadow: inset 0 0 0 1px var(--primary);
            background: color-mix(in srgb, var(--primary) 5%, var(--surface));
        }
        input {
            accent-color: var(--primary);
            inline-size: 1rem;
            block-size: 1rem;
        }
        .preview {
            display: grid;
            place-items: center;
            background: var(--muted);
            border-radius: var(--radius-size-surface-sm);
            padding: 0.875rem;
            margin-bottom: 0.4rem;
        }
        .page {
            display: grid;
            grid-template-columns: 24% 1fr;
            width: min(100%, 9rem);
            height: 5rem;
            border-radius: var(--radius-size-surface-sm);
            overflow: hidden;
            background: var(--surface);
        }
        .page.top {
            grid-template-columns: 1fr;
            grid-template-rows: 22% 1fr;
        }
        .page span:first-child {
            background: var(--primary);
        }
        .page span:last-child {
            margin: 0.6rem;
            background: repeating-linear-gradient(var(--border) 0 4px, transparent 4px var(--pitch, 14px));
        }
        .dense {
            --pitch: 8px;
        }
        @container (width < 30rem) {
            label {
                grid-template-columns: 30% 1fr;
                column-gap: 0.75rem;
            }
            .preview {
                grid-row: span 2;
                margin: 0;
                padding: 0.35rem;
            }
            .page {
                height: 3rem;
            }
            .page span:last-child {
                margin: 0.3rem;
            }
        }
    `,
})
export class WizardDemo {
    readonly routeParam = input<string>();
    private readonly router = inject(Router);
    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
    readonly host = computed(() => {
        const mode = this.routeParam() && this.router.lastSuccessfulNavigation()?.finalUrl?.queryParamMap.get('host');
        return mode === 'dialog' || mode === 'drawer' ? mode : null;
    });
    constructor() {
        afterRenderEffect(() => {
            const dialog = this.dialog()?.nativeElement;
            if (this.host() === 'dialog') dialog?.showModal();
            else dialog?.close();
        });
    }
    place(host: 'dialog' | 'drawer' | null) {
        this.done.set(false);
        void this.router.navigate([], { queryParams: { host }, queryParamsHandling: 'merge' });
    }
    finish() {
        this.steps.go(0);
        this.done.set(true);
        if (this.routeParam())
            void this.router.navigate([], {
                queryParams: { host: null, step: null },
                queryParamsHandling: 'merge',
                replaceUrl: true,
            });
    }
    readonly settings = signal({ layout: '', density: '' });
    readonly fields = form(this.settings);
    readonly done = signal(false);
    readonly steps = new StepperCore([
        {
            id: 'layout',
            label: 'Layout',
            error: () => (this.settings().layout ? null : 'Choose a navigation layout to continue.'),
        },
        {
            id: 'spacing',
            label: 'Spacing',
            error: () => (this.settings().density ? null : 'Choose a spacing or skip this step.'),
            skip: () => this.settings.update((settings) => ({ ...settings, density: 'Relaxed' })),
        },
        { id: 'review', label: 'Review' },
    ]);
    readonly layouts = [
        { name: 'Sidebar', help: 'Keep nested sections visible.' },
        { name: 'Top bar', help: 'Leave more room for wide pages.' },
    ];
    readonly densities = [
        { name: 'Relaxed', help: 'Give each row room to breathe.' },
        { name: 'Compact', help: 'See more rows at once.' },
    ];
}
