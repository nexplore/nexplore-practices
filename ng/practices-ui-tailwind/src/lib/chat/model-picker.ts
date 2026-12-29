import { CdkMenu, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import type { PuiChoice } from '../choice/choice';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';

/** Select by ID. Model availability, downloads and switching policies stay with the application. */
@Component({
    selector: 'pui-chat-model-picker',
    imports: [CdkMenu, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger, PuiIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-model-picker' },
    template: `
        <button
            type="button"
            [cdkMenuTriggerFor]="menu"
            [disabled]="disabled() || readonly()"
            [title]="label('Practices.Chat_model')"
            (blur)="touch.emit()"
        >
            <span class="sr-only">{{ label('Practices.Chat_model') }}</span>
            <span>{{ label(selected()?.label ?? 'Practices.Chat_chooseModel') }}</span>
            <pui-icon name="chevron-down" size="xs" />
        </button>
        <ng-template #menu>
            <div class="pui-chat-model-menu pui-split-menu" cdkMenu [attr.aria-label]="label('Practices.Chat_model')">
                @for (option of options(); track option.id) {
                    @let active = option.id === value();
                    <button
                        type="button"
                        cdkMenuItemRadio
                        [cdkMenuItemChecked]="active"
                        [cdkMenuItemDisabled]="!!option.disabled || disabled() || readonly()"
                        (cdkMenuItemTriggered)="value.set(option.id)"
                    >
                        <span
                            >{{ label(option.label) }}
                            @if (option.description; as description) {
                                <small>{{ label(description) }}</small>
                            }
                        </span>
                        @if (active) {
                            <pui-icon name="check" size="xs" />
                        }
                    </button>
                }
                @if (actions().length) {
                    <div role="separator"></div>
                    @for (command of actions(); track command.id) {
                        <button
                            type="button"
                            cdkMenuItem
                            [cdkMenuItemDisabled]="!!command.disabled || disabled() || readonly()"
                            (cdkMenuItemTriggered)="action.emit(command.id)"
                        >
                            <span
                                >{{ label(command.label) }}
                                @if (command.description; as description) {
                                    <small>{{ label(description) }}</small>
                                }
                            </span>
                        </button>
                    }
                }
            </div>
        </ng-template>
    `,
})
export class PuiChatModelPickerComponent implements FormValueControl<string> {
    readonly options = input.required<readonly PuiChoice[]>();
    readonly value = model('');
    readonly disabled = input(false);
    readonly readonly = input(false);
    readonly touch = output<void>();
    /** Commands participate in the same keyboard sequence as the choices without changing the model ID. */
    readonly actions = input<readonly PuiChoice[]>([]);
    readonly action = output<string>();
    protected readonly selected = computed(() => this.options().find((option) => option.id === this.value()));
    protected readonly label = injectLabel();
}
