import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiSegmentedControlComponent } from '@nexplore/practices-ui-tailwind';
import { featureRoutes } from './features';
import { sizes, counts, tasks, recommend, Size, Count, Task } from './recommend';

@Component({
    selector: 'app-selection-guide',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, PuiSegmentedControlComponent],
    host: { class: 'grid max-w-2xl gap-control-padding-x' },
    template: `
        <label
            >What are people doing?
            <select #task (change)="goal.set(tasks[task.selectedIndex])">
                @for (option of tasks; track option) {
                    <option>{{ option }}</option>
                }
            </select>
        </label>
        <label
            >How many options?
            <select #size (change)="source.set(sizes[size.selectedIndex])">
                @for (option of sizes; track option) {
                    <option [selected]="source() === option">{{ option }}</option>
                }
            </select>
        </label>
        <div class="gap-stack-gap grid">
            <span>How many usually get selected?</span>
            <pui-segmented-control
                label="Usual selection"
                [options]="counts"
                [value]="picked()"
                (valueChange)="pick($event)"
            />
        </div>
        <div aria-live="polite" class="gap-stack-gap rounded-surface-md bg-accent p-control-padding-x grid">
            <a class="text-primary font-medium" [routerLink]="routes.get(result().name)">{{ result().name }} →</a>
            <p>{{ result().reason }}</p>
        </div>
        <p>
            One independent yes or no? Use a <a routerLink="/checkboxes">checkbox</a>. For an explicit answer, offer
            both options as radios. For switching whole panels, use <a routerLink="/tabs">tabs</a>.
        </p>
    `,
    styles: `
        label {
            display: grid;
            gap: var(--space-stack-gap);
        }
        select {
            min-width: 0;
            min-height: var(--size-touch-min);
            padding-inline: var(--space-control-padding-x);
            border-radius: var(--field-radius);
            background: var(--muted);
            color: inherit;
        }
        a {
            text-decoration: underline;
        }
    `,
})
export class SelectionGuide {
    readonly routes = featureRoutes;
    readonly sizes = sizes;
    readonly counts = counts.map((label) => ({ id: label, label }));
    pick(value: string) {
        const match = counts.find((count) => count === value);
        if (match) this.picked.set(match);
    }
    readonly tasks = tasks;
    readonly source = signal<Size>('Needs search');
    readonly picked = signal<Count>('A few');
    readonly goal = signal<Task>('Choose values');
    readonly result = computed(() => recommend(this.source(), this.picked(), this.goal()));
}
