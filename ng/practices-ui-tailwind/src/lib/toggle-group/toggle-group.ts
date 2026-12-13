import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { NgTemplateOutlet } from '@angular/common';
import { PuiChoice, PuiChoiceTemplate, updateChoices } from '../choice/choice';

@Component({
    selector: 'pui-toggle-group',
    imports: [NgTemplateOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-toggle-group', role: 'group', '[attr.aria-label]': 'label()' },
    template: `
        @for (option of options(); track option.id) {
            <button
                data-part="option"
                [attr.aria-label]="option.label"
                type="button"
                [disabled]="disabled() || readonly() || option.disabled"
                [attr.aria-pressed]="selected().has(option.id)"
                (blur)="touch.emit()"
                (click)="toggle(option)"
            >
                @if (optionTemplate(); as custom) {
                    <ng-container
                        *ngTemplateOutlet="custom; context: { $implicit: option, selected: selected().has(option.id) }"
                    />
                } @else {
                    <span data-part="check" aria-hidden="true"></span>
                    <span data-part="label">{{ option.label }}</span>
                }
            </button>
        }
    `,
})
export class PuiToggleGroupComponent implements FormValueControl<string[]> {
    readonly optionTemplate = input<PuiChoiceTemplate>();
    readonly label = input.required<string>();
    readonly options = input.required<readonly PuiChoice[]>();
    readonly value = model<string[]>([]);
    readonly disabled = input(false);
    readonly readonly = input(false);
    readonly touch = output<void>();
    protected readonly selected = computed(() => new Set(this.value()));

    protected toggle(option: PuiChoice) {
        this.value.set(updateChoices(this.value(), [option.id], !this.selected().has(option.id)));
    }
}
