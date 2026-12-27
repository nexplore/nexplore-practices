import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    Injector,
    input,
    runInInjectionContext,
    signal,
} from '@angular/core';
import { Command, command, CommandInput, isCommand } from '@nexplore/practices-ng-commands';
import { PuiLabelPipe } from '../labels/label.pipe';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiHideIfEmptyTextDirective } from '../util/hide-if-empty-text.directive';
import { DialogAction, DialogContent, PuiDialogActionTemplate } from './action-dialog.types';
import { DialogTemplateContentComponent } from './dialog-template-content.component';
import { PuiModalContentDirective } from './modal-content.directive';
import { PuiModalFooterActionDirective } from './modal-footer-action.directive';
import { PuiModalSubtitleDirective } from './modal-subtitle.directive';
import { PuiModalTitleDirective } from './modal-title.directive';
import { PuiModalComponent } from './modal.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-action-dialog',
    templateUrl: './action-dialog.component.html',
    imports: [
        PuiModalComponent,
        PuiModalContentDirective,
        PuiModalTitleDirective,
        PuiModalSubtitleDirective,
        PuiModalFooterActionDirective,
        PuiButtonDirective,
        PuiLabelPipe,
        PuiIconComponent,
        DialogTemplateContentComponent,
        PuiHideIfEmptyTextDirective,
    ],
    host: { class: 'pui-action-dialog' },
})
export class ActionDialogComponent<TAction extends PuiDialogActionTemplate<any, TDialogData>, TDialogData = unknown> {
    private readonly _injector = inject(Injector);

    readonly title = input<DialogContent | null>(null);
    readonly subtitle = input<DialogContent | null>(null);
    readonly content = input<DialogContent | null>(null);
    readonly contentInputs = input<unknown>({});
    readonly hideCloseButton = input(false);

    readonly data = inject<TDialogData>(DIALOG_DATA);
    readonly dialogRef = inject(DialogRef);

    /** The dialog actions. Action command inputs get normalized to commands when set. */
    readonly actions = input<DialogAction<TAction>[], TAction[]>([], {
        transform: (value: TAction[]) => this._normalizeActions(value),
    });

    /** The command that gets triggered with the action, for actions without an own command. */
    readonly commandInput = input<CommandInput<TAction, any> | null>(null, { alias: 'command' });
    readonly command = command.fromInputSignal(this.commandInput);

    /** Bind each button to its own argument type once. The click itself takes no arguments. */
    protected readonly buttons = computed(() => {
        const fallback = this.command();
        return runInInjectionContext(this._injector, () =>
            this.actions().map((action: TAction) => {
                const status = { silent: this.isActionSilent(action) };
                const invoke = action.command
                    ? command.fromInput<TDialogData, unknown, void>(action.command, {
                          status,
                          mapArguments: () => this.data,
                      })
                    : fallback
                      ? command.fromInput<TAction, unknown, void>(fallback, { status, mapArguments: () => action })
                      : null;
                return { action, invoke };
            })
        );
    });

    /** The dialog command and all action commands. */
    readonly allCommands = computed(() =>
        [this.command(), ...this.actions().map((a) => a.command)].filter((c): c is Command<any, any> => isCommand(c))
    );

    /** `true` while a non-blocking command is running (blocking commands show the status hub overlay instead). */
    readonly busy = computed(() => this.allCommands().some((c) => !c.options?.status?.blocking && c.busySignal()));

    protected readonly isContentEmpty = signal(false);

    isActionSilent(action: TAction) {
        if (isCommand(action.command)) {
            return !action.command.options?.status?.blocking && !action.command.options?.status?.progressMessage;
        } else {
            return true;
        }
    }

    private _normalizeActions(value: TAction[] | null | undefined): DialogAction<TAction>[] {
        return runInInjectionContext(this._injector, () => {
            (value ?? []).forEach((action) => {
                if (action.command) {
                    action.command = command.fromInput(action.command);
                }
            });
            return (value ?? []) as DialogAction<TAction>[];
        });
    }
}
