import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { NgTemplateOutlet } from '@angular/common';
import { PuiChoice, PuiChoiceTemplate } from '../choice/choice';

let nextGroup = 0;

@Component({
    selector: 'pui-segmented-control',
    imports: [NgTemplateOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-segmented-control', role: 'radiogroup', '[attr.aria-label]': 'label()' },
    template: `
        @for (option of options(); track option.id) {
            <label
                data-part="option"
                class="relative flex min-h-touch-min flex-1 cursor-pointer items-center justify-center rounded-button px-control-padding-x has-checked:bg-surface has-checked:text-primary has-focus-visible:outline has-focus-visible:outline-ring has-disabled:opacity-50"
            >
                <input
                    class="sr-only"
                    type="radio"
                    [attr.aria-label]="option.label"
                    [name]="group"
                    [value]="option.id"
                    [checked]="value() === option.id"
                    [disabled]="disabled() || readonly() || option.disabled"
                    (change)="value.set(option.id)"
                    (blur)="touch.emit()"
                />
                @if (optionTemplate(); as custom) {
                    <ng-container
                        *ngTemplateOutlet="custom; context: { $implicit: option, selected: value() === option.id }"
                    />
                } @else {
                    {{ option.label }}
                }
            </label>
        }
    `,
})
export class PuiSegmentedControlComponent implements FormValueControl<string> {
    readonly optionTemplate = input<PuiChoiceTemplate>();
    readonly label = input.required<string>();
    readonly options = input.required<readonly PuiChoice[]>();
    readonly value = model('');
    readonly disabled = input(false);
    readonly readonly = input(false);
    readonly touch = output<void>();
    protected readonly group = `pui-segment-${nextGroup++}`;
}
