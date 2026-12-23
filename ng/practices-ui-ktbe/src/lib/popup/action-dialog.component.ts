import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
    Component,
    inject,
    Injector,
    computed,
    linkedSignal,
    model,
    runInInjectionContext,
    ChangeDetectionStrategy,
} from '@angular/core';
import { Command, command, isCommand } from '@nexplore/practices-ng-commands';
import { CombinedCommandInput } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { PuibeButtonDirective } from '../button/button.directive';
import { PuibeIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuibeHideIfEmptyTextDirective } from '../util/hide-if-empty-text.directive';
import { DialogAction, DialogContent, PuibeDialogActionTemplate } from './action-dialog.types';
import { DialogTemplateContentComponent } from './dialog-template-content.component';
import { PuibeModalContentDirective } from './modal-content.directive';
import { PuibeModalFooterActionDirective } from './modal-footer-action.directive';
import { PuibeModalSubtitleDirective } from './modal-subtitle.directive';
import { PuibeModalTitleDirective } from './modal-title.directive';
import { PuibeModalComponent } from './modal.component';

@Component({
    selector: 'puibe-action-dialog',
    standalone: true,
    templateUrl: './action-dialog.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        PuibeModalComponent,
        PuibeModalContentDirective,
        PuibeModalTitleDirective,
        PuibeModalSubtitleDirective,
        PuibeModalFooterActionDirective,
        PuibeButtonDirective,
        TranslatePipe,
        PuibeIconSpinnerComponent,
        DialogTemplateContentComponent,
        PuibeHideIfEmptyTextDirective,
    ],
})
export class ActionDialogComponent<
    TAction extends PuibeDialogActionTemplate<unknown, TDialogData>,
    TDialogData = unknown,
> {
    private readonly _injector = inject(Injector);

    // model() instead of input(): PuibeActionDialogService sets the values on the component instance.
    public readonly titleSignal = model<DialogContent>(undefined, { alias: 'title' });
    public readonly subtitleSignal = model<DialogContent>(undefined, { alias: 'subtitle' });
    public readonly contentSignal = model<DialogContent>(undefined, { alias: 'content' });
    public readonly contentInputsSignal = model<unknown>(undefined, { alias: 'contentInputs' });
    public readonly busySignal = model(false, { alias: 'busy' });
    public readonly hideCloseButtonSignal = model<boolean | undefined>(undefined, { alias: 'hideCloseButton' });
    public readonly actionsSignal = model<DialogAction<TAction>[] | undefined>(undefined, { alias: 'actions' });

    private readonly _hasContentSignal = computed(() => !!this.contentSignal());
    protected readonly isContentEmptySignal = linkedSignal({
        source: this._hasContentSignal,
        computation: () => false,
    });

    protected readonly hideDoubleDividerLineSignal = computed(
        () => !this._hasContentSignal() || this.isContentEmptySignal()
    );

    public set title(value: DialogContent) {
        this.titleSignal.set(value);
    }
    public get title(): DialogContent {
        return this.titleSignal();
    }

    public set subtitle(value: DialogContent) {
        this.subtitleSignal.set(value);
    }
    public get subtitle(): DialogContent {
        return this.subtitleSignal();
    }

    public set content(value: DialogContent) {
        this.contentSignal.set(value);
    }
    public get content(): DialogContent {
        return this.contentSignal();
    }

    public set contentInputs(value: unknown) {
        this.contentInputsSignal.set(value);
    }
    public get contentInputs(): unknown {
        return this.contentInputsSignal();
    }

    public set busy(value: boolean) {
        this.busySignal.set(value);
    }
    public get busy(): boolean {
        return this.busySignal();
    }

    public set hideCloseButton(value: boolean) {
        this.hideCloseButtonSignal.set(value);
    }
    public get hideCloseButton(): boolean {
        return this.hideCloseButtonSignal();
    }

    public set actions(value: DialogAction<TAction>[]) {
        this.actionsSignal.set(value);
    }
    public get actions(): DialogAction<TAction>[] {
        return this.actionsSignal();
    }

    public data = inject<TDialogData>(DIALOG_DATA);
    public dialogRef = inject(DialogRef);

    public readonly commandInputSignal = model<CombinedCommandInput<TAction, unknown> | null>(null, {
        alias: 'command',
    });
    protected readonly commandSignal = command.fromInputSignal(this.commandInputSignal);

    public set command(value: CombinedCommandInput<TAction, unknown>) {
        this.commandInputSignal.set(value);
    }

    public get command(): Command<TAction, unknown> {
        return this.commandSignal();
    }

    public setActions(value: TAction[]) {
        runInInjectionContext(this._injector, () => {
            // Copies the actions: they may be reused for several dialogs (e.g. a constant), and the commands created here
            // belong to this dialog.
            this.actions = value.map((action) => {
                if (!action.command) {
                    return action;
                }
                const commandOptions = action.commandOptions;
                return {
                    ...action,
                    command: commandOptions
                        ? command.fromInput(action.command, commandOptions)
                        : command.fromInput(action.command),
                };
            }) as DialogAction<TAction>[];
        });
    }

    public isActionSilent(action: TAction) {
        if (isCommand(action.command)) {
            return !action.command.options?.status?.blocking && !action.command.options?.status?.progressMessage;
        } else {
            return true;
        }
    }
}
