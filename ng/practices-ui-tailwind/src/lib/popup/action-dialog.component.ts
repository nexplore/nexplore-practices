import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import {
    ChangeDetectionStrategy,
    Component,
    inject,
    Injector,
    input,
    runInInjectionContext,
    signal,
} from '@angular/core';
import { Command, command, isCommand } from '@nexplore/practices-ng-commands';
import { CombinedCommandInput } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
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
        TranslateModule,
        PuiIconSpinnerComponent,
        DialogTemplateContentComponent,
        PuiHideIfEmptyTextDirective,
    ],
})
export class ActionDialogComponent<TAction extends PuiDialogActionTemplate<any, TDialogData>, TDialogData = unknown> {
    private readonly _injector = inject(Injector);

    readonly title = input<DialogContent | null>(null);
    readonly subtitle = input<DialogContent | null>(null);
    readonly content = input<DialogContent | null>(null);
    readonly contentInputs = input<unknown>({});
    readonly busy = input(false);
    readonly hideCloseButton = input(false);

    data = inject<TDialogData>(DIALOG_DATA);
    dialogRef = inject(DialogRef);

    /** The dialog actions. Action command inputs get normalized to commands when set. */
    readonly actions = input<DialogAction<TAction>[], TAction[]>([], {
        transform: (value: TAction[]) => this._normalizeActions(value),
    });

    public readonly commandInputSignal = input<CombinedCommandInput<TAction, any> | null>(null, { alias: 'command' });
    protected readonly commandSignal = command.fromInputSignal(this.commandInputSignal);

    get command(): Command<TAction, any> | null {
        return this.commandSignal();
    }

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
