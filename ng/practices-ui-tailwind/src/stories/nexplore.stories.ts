import { ChangeDetectionStrategy, Component, input, signal, ViewEncapsulation } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiBadgeComponent } from '../lib/badge/badge.component';
import { PuiButtonDirective } from '../lib/button/button.directive';
import { PuiFormFieldComponent } from '../lib/form-field/form-field.component';
import { PuiLabelDirective } from '../lib/form-field/label.directive';
import { PuiInputDirective } from '../lib/input/input.directive';

@Component({
    selector: 'pui-nexplore-story',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    styleUrl: '../theme-nexplore.css',
    imports: [
        PuiBadgeComponent,
        PuiButtonDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        FormField,
    ],
    host: { class: 'pui-nexplore-story', '[attr.data-theme]': 'mode()' },
    template: `
        <main class="mx-auto grid max-w-3xl gap-6 bg-background p-4 font-sans text-foreground">
            <nav class="flex flex-wrap gap-6 text-sm" aria-label="Theme sections">
                <a href="#palette" class="border-b-4 border-ring pb-2">Palette</a>
                <a href="#preview" class="text-link">Preview</a>
            </nav>
            <header id="palette" class="grid gap-2">
                <h1 class="m-0 text-h2 font-semibold">Nexplore</h1>
                <p class="m-0 text-lead">Brand colours 2026</p>
            </header>
            <ul class="m-0 grid list-none grid-cols-3 gap-2 p-0 text-sm sm:grid-cols-5">
                @for (swatch of palette; track swatch.name) {
                    <li class="grid gap-2">
                        <span class="h-12 rounded-surface-sm" [style.background-color]="swatch.color"></span
                        >{{ swatch.name }}
                    </li>
                }
            </ul>
            <section id="preview" class="grid gap-4 rounded-surface-lg bg-surface p-4 text-surface-foreground">
                <h2 class="m-0 text-h3 font-semibold">Release notes</h2>
                <table class="w-full text-left text-sm">
                    <thead>
                        <tr>
                            <th scope="col">Document</th>
                            <th scope="col">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr class="border-y border-border">
                            <td class="py-3">{{ saved() }}</td>
                            <td>
                                <pui-badge class="bg-(--primitive-secondary-400) text-(color:--primitive-neutral-0)"
                                    >Draft</pui-badge
                                >
                            </td>
                        </tr>
                    </tbody>
                </table>
                <pui-form-field [hideOptional]="true">
                    <label puiLabel>Document title</label>
                    <input puiInput [formField]="editor.title" />
                </pui-form-field>
                <div role="alert" class="rounded-surface-md bg-secondary-subtle p-3 text-sm">
                    {{ saved() === draft().title ? 'Only editors can see this draft.' : 'You have unsaved changes.' }}
                </div>
                <div class="flex flex-wrap gap-3">
                    <button puiButton variant="primary" (click)="saved.set(draft().title)">Save draft</button>
                    <button puiButton (click)="draft.set({ title: saved() })">Reset</button>
                </div>
            </section>
        </main>
    `,
})
class NexploreStoryComponent {
    readonly mode = input<'light' | 'dark'>('light');
    readonly saved = signal('Winter edition');
    readonly draft = signal({ title: this.saved() });
    readonly editor = form(this.draft);
    readonly palette = [
        { name: 'Orange', color: 'var(--primitive-brand-500)' },
        { name: 'Signalblau', color: 'var(--primitive-secondary-400)' },
        { name: 'Rosa', color: 'var(--primitive-secondary-200)' },
        { name: 'Lila', color: 'var(--primitive-secondary-300)' },
        { name: 'Dunkelblau', color: 'var(--primitive-secondary-500)' },
    ];
}

export default { title: 'PUI/Nexplore', component: NexploreStoryComponent } satisfies Meta<NexploreStoryComponent>;
export const Light: StoryObj<NexploreStoryComponent> = { args: { mode: 'light' }, globals: { appearance: 'light' } };
export const Dark: StoryObj<NexploreStoryComponent> = { args: { mode: 'dark' }, globals: { appearance: 'dark' } };
