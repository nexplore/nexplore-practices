import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    effect,
    ElementRef,
    input,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { injectRouteSelection } from '../util/route-selection';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
export interface WizardStep {
    id?: string;
    label: string;
    valid?: () => boolean;
    error?: () => string | null;
    pending?: () => boolean;
    skip?: () => void;
}
export class StepperCore {
    private readonly current = signal(0);
    private readonly visited = signal(new Set([0]));
    private readonly attempted = signal(new Set<number>());
    readonly index = this.current.asReadonly();
    constructor(
        readonly steps: readonly WizardStep[],
        readonly linear = true
    ) {
        if (!steps.length) throw new Error('Empty step list');
        const ids = steps.map((step, index) => step.id ?? String(index + 1));
        if (ids.includes('') || new Set(ids).size !== ids.length)
            throw new Error('Wizard step ids must be unique and non-empty');
    }
    valid(index: number) {
        const step = this.steps[index];
        return !step.pending?.() && !step.error?.() && (step.valid?.() ?? true);
    }
    error(index: number) {
        const step = this.steps[index];
        if (!this.attempted().has(index) || step.pending?.()) return null;
        return step.error?.() || (step.valid?.() === false ? 'Practices.Blocks_stepInvalid' : null);
    }
    validate(until: number) {
        const invalid = this.steps.findIndex((_, index) => index < until && !this.valid(index));
        if (invalid >= 0) this.attempted.update((attempted) => new Set(attempted).add(invalid));
        return invalid;
    }
    canVisit(index: number) {
        return (
            Number.isInteger(index) &&
            index >= 0 &&
            index < this.steps.length &&
            (index <= this.index() ||
                !this.linear ||
                this.steps.slice(0, index).every((_, position) => this.valid(position)))
        );
    }
    go(index: number) {
        if (!this.canVisit(index)) return;
        this.visited.update((visited) => new Set(visited).add(index));
        this.current.set(index);
    }
    completed(index: number) {
        return index < this.index() && this.visited().has(index) && this.valid(index);
    }
    complete() {
        return this.steps.every((_, index) => this.valid(index));
    }
}
@Component({
    selector: 'pui-wizard-shell',
    imports: [PuiIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-wizard-shell', '[attr.data-embedded]': 'embedded() || null', '[attr.aria-busy]': 'busy()' },
    template: ` @let current = core().steps[core().index()];
        <header data-part="progress">
            <ng-content select="[puiTopBar]" />
            <button
                #summary
                type="button"
                data-part="summary"
                [attr.aria-expanded]="expanded()"
                (keydown.escape)="collapse($event, summary)"
                (click)="expanded.set(!expanded())"
            >
                <span>{{
                    label('Practices.Blocks_stepCount', { index: core().index() + 1, count: core().steps.length })
                }}</span>
                <strong>{{ label(current.label) }}</strong>
                <pui-icon [name]="expanded() ? 'chevron-up' : 'chevron-down'" size="xs" />
            </button>
            <div data-part="meter" aria-hidden="true">
                @for (step of core().steps; track $index) {
                    <span [class.filled]="$index <= core().index()" [class.invalid]="core().error($index)"></span>
                }
            </div>
            <ol class="pui-wizard-steps" [class.expanded]="expanded()">
                @for (step of core().steps; track $index) {
                    <li [class.complete]="core().completed($index)" [class.invalid]="core().error($index)">
                        <button
                            type="button"
                            [disabled]="busy() || !core().canVisit($index)"
                            [attr.aria-invalid]="core().error($index) ? true : null"
                            [attr.aria-current]="core().index() === $index ? 'step' : null"
                            data-part="step"
                            (keydown.escape)="collapse($event, summary)"
                            (click)="go($index)"
                        >
                            <span data-part="marker" aria-hidden="true">
                                @if (step.pending?.()) {
                                    <pui-icon name="spinner" size="xs" />
                                } @else if (core().error($index)) {
                                    <pui-icon name="warning" size="xs" />
                                } @else if (core().completed($index)) {
                                    <pui-icon name="check" size="xs" />
                                } @else {
                                    {{ $index + 1 }}
                                }
                            </span>
                            <span>{{ label(step.label) }}</span>
                        </button>
                    </li>
                }
            </ol>
        </header>
        <div #panel data-part="panel" tabindex="-1" role="group" [attr.aria-label]="label(current.label)">
            @if (core().error(core().index()); as error) {
                <div data-part="error" role="alert"><pui-icon name="warning" size="xs" />{{ label(error) }}</div>
            }
            <ng-content />
            @if (current.pending?.()) {
                <div role="status">{{ label('Practices.Blocks_checking') }}</div>
            }
        </div>
        <footer data-part="actions">
            @if (core().index()) {
                <button type="button" data-part="back" [disabled]="busy()" (click)="go(core().index() - 1)">
                    <pui-icon name="arrow-left" size="xs" /> {{ label('Practices.Blocks_back') }}
                </button>
            }
            <ng-content select="[puiWizardActions]" />
            @if (core().index() + 1 < core().steps.length) {
                @if (current.skip) {
                    <button
                        type="button"
                        data-part="skip"
                        [disabled]="busy() || current.pending?.()"
                        (click)="current.skip(); advance()"
                    >
                        {{ label('Practices.Blocks_skipStep') }}
                    </button>
                }
                <button type="button" [disabled]="busy() || current.pending?.()" data-part="next" (click)="advance()">
                    {{ label('Practices.Blocks_next') }} <pui-icon name="arrow-right" size="xs" />
                </button>
            } @else {
                <button type="button" data-part="finish" [disabled]="busy() || current.pending?.()" (click)="advance()">
                    {{ label(finishLabel()) }} <pui-icon name="check" size="xs" />
                </button>
            }
        </footer>`,
})
export class PuiWizardShellComponent {
    readonly core = input.required<StepperCore>();
    readonly embedded = input(false);
    protected readonly expanded = signal(false);
    readonly busy = input(false);
    readonly finishLabel = input('Practices.Blocks_finish');
    readonly routeParam = input<string>();
    private readonly route = injectRouteSelection(this.routeParam);
    private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
    private previous?: number;
    constructor() {
        effect(() => {
            const requested = this.route.value();
            if (requested === undefined) return;
            const core = this.core();
            untracked(() => {
                const target =
                    requested === null ? 0 : core.steps.findIndex((_, index) => this.stepId(index) === requested);
                if (core.canVisit(target)) core.go(target);
                else this.route.navigate(this.stepId(core.index()), true);
            });
        });
        afterRenderEffect(() => {
            const index = this.core().index();
            if (this.previous !== undefined && this.previous !== index) {
                this.expanded.set(false);
                this.focusPanel();
            }
            this.previous = index;
        });
    }
    private stepId(index: number) {
        return this.core().steps[index].id ?? String(index + 1);
    }
    protected collapse(event: Event, summary: HTMLButtonElement) {
        if (!this.expanded()) return;
        event.preventDefault();
        event.stopPropagation();
        this.expanded.set(false);
        summary.focus();
    }
    private focusPanel() {
        const panel = this.panel().nativeElement;
        panel.scrollTop = 0;
        panel.focus();
    }
    go(index: number) {
        this.expanded.set(false);
        if (index === this.core().index()) return this.focusPanel();
        if (!this.busy() && this.core().canVisit(index) && !this.route.navigate(this.stepId(index)))
            this.core().go(index);
    }
    advance() {
        if (this.busy()) return;
        const core = this.core();
        const next = core.index() + 1;
        const last = next === core.steps.length;
        const invalid = last || core.linear ? core.validate(next) : -1;
        if (invalid >= 0) {
            if (invalid !== core.index()) this.go(invalid);
            else this.focusPanel();
        } else if (last) this.finished.emit();
        else this.go(next);
    }
    readonly finished = output<void>();
    readonly label = injectLabel();
}
