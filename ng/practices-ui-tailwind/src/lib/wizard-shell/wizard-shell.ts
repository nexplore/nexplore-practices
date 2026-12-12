import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiShellResponsiveDirective } from '../shell-core/shell-core';
export interface WizardStep {
    label: string;
    valid?: () => boolean;
}
export class StepperCore {
    private readonly current = signal(0);
    readonly index = this.current.asReadonly();
    constructor(
        readonly steps: readonly WizardStep[],
        readonly linear = true,
    ) {
        if (!steps.length) throw new Error('Empty step list');
    }
    canVisit(index: number) {
        return (
            Number.isInteger(index) &&
            index >= 0 &&
            index < this.steps.length &&
            (index <= this.index() ||
                !this.linear ||
                this.steps.slice(0, index).every((step) => step.valid?.() ?? true))
        );
    }
    go(index: number) {
        if (this.canVisit(index)) this.current.set(index);
    }
    complete() {
        return this.steps.every((step) => step.valid?.() ?? true);
    }
}
@Component({
    selector: 'pui-wizard-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective],
    host: { class: 'pui-wizard-shell' },
    template: ` <header>
            <ng-content select="[puiTopBar]" />
            <ol>
                @for (step of core().steps; track $index) {
                    <li>
                        <button
                            type="button"
                            [disabled]="!core().canVisit($index)"
                            [attr.aria-current]="core().index() === $index ? 'step' : null"
                            (click)="core().go($index)"
                        >
                            {{ label(step.label) }}
                        </button>
                    </li>
                }
            </ol>
        </header>
        <main><ng-content /></main>
        <footer>
            <button type="button" [disabled]="!core().index()" (click)="core().go(core().index() - 1)">
                {{ label('Practices.Blocks_back') }}
            </button>
            @if (core().index() + 1 < core().steps.length) {
                <button
                    type="button"
                    [disabled]="!core().canVisit(core().index() + 1)"
                    (click)="core().go(core().index() + 1)"
                >
                    {{ label('Practices.Blocks_next') }}
                </button>
            } @else {
                <button type="button" [disabled]="!core().complete()" (click)="finished.emit()">
                    {{ label('Practices.Blocks_finish') }}
                </button>
            }
        </footer>`,
})
export class PuiWizardShellComponent {
    readonly core = input.required<StepperCore>();
    readonly finished = output<void>();
    readonly label = injectLabel();
}
