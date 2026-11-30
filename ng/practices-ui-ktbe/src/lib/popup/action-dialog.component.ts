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
import type { CommandOptions } from '@nexplore/practices-ng-commands';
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
export class ActionDialogComponent<TAction extends PuibeDialogActionTemplate<any, TDialogData>, TDialogData = unknown> {
    private readonly _injector = inject(Injector);

    // Models instead of signal inputs: PuibeActionDialogService sets the values on the component instance.
    // The property accessors below keep that API.
    readonly titleSignal = model<DialogContent>(undefined, { alias: 'title' });
    readonly subtitleSignal = model<DialogContent>(undefined, { alias: 'subtitle' });
    readonly contentSignal = model<DialogContent>(undefined, { alias: 'content' });
    readonly contentInputsSignal = model<unknown>(undefined, { alias: 'contentInputs' });
    readonly busySignal = model(false, { alias: 'busy' });
    readonly hideCloseButtonSignal = model<boolean | undefined>(undefined, { alias: 'hideCloseButton' });
    readonly actionsSignal = model<DialogAction<TAction>[] | undefined>(undefined, { alias: 'actions' });

    /**
     * Reported by puibeHideIfEmptyText (a signal, because it reports from a MutationObserver, possibly after the view was
     * checked: NG0100). Reset when the content element is added or removed: the directive of a new content element only
     * reports changes, so an old `true` would otherwise keep hiding the divider line for non-empty content.
     */
    private readonly _hasContent = computed(() => !!this.contentSignal());
    protected readonly isContentEmpty = linkedSignal({
        // A computed, so that only a change between content and no content resets the state, not new content.
        source: this._hasContent,
        computation: () => false,
    });

    protected readonly hideDoubleDividerLine = computed(() => !this.contentSignal() || this.isContentEmpty());

    set title(value: DialogContent) {
        this.titleSignal.set(value);
    }
    get title(): DialogContent {
        return this.titleSignal();
    }

    set subtitle(value: DialogContent) {
        this.subtitleSignal.set(value);
    }
    get subtitle(): DialogContent {
        return this.subtitleSignal();
    }

    set content(value: DialogContent) {
        this.contentSignal.set(value);
    }
    get content(): DialogContent {
        return this.contentSignal();
    }

    set contentInputs(value: unknown) {
        this.contentInputsSignal.set(value);
    }
    get contentInputs(): unknown {
        return this.contentInputsSignal();
    }

    set busy(value: boolean) {
        this.busySignal.set(value);
    }
    get busy(): boolean {
        return this.busySignal();
    }

    set hideCloseButton(value: boolean | undefined) {
        this.hideCloseButtonSignal.set(value);
    }
    get hideCloseButton(): boolean | undefined {
        return this.hideCloseButtonSignal();
    }

    set actions(value: DialogAction<TAction>[] | undefined) {
        this.actionsSignal.set(value);
    }
    get actions(): DialogAction<TAction>[] | undefined {
        return this.actionsSignal();
    }

    data = inject<TDialogData>(DIALOG_DATA);
    dialogRef = inject(DialogRef);

    public readonly commandInputSignal = model<CombinedCommandInput<TAction, any> | null>(null, { alias: 'command' });
    protected readonly commandSignal = command.fromInputSignal(this.commandInputSignal);

    set command(value: CombinedCommandInput<TAction, any>) {
        this.commandInputSignal.set(value);
    }

    get command(): Command<TAction, any> {
        return this.commandSignal();
    }

    setActions(value: TAction[]) {
        runInInjectionContext(this._injector, () => {
            // Copies the actions: they may be reused for several dialogs (e.g. a constant), and the commands created here
            // belong to this dialog.
            this.actions = value.map((action) => {
                if (!action.command) {
                    return action;
                }
                const commandOptions = (action as { commandOptions?: CommandOptions<any> }).commandOptions;
                return {
                    ...action,
                    command: commandOptions
                        ? command.fromInput(action.command, commandOptions)
                        : command.fromInput(action.command),
                };
            }) as any;
        });
    }

    isActionSilent(action: TAction) {
        if (isCommand(action.command)) {
            return !action.command.options?.status?.blocking && !action.command.options?.status?.progressMessage;
        } else {
            return true;
        }
    }
}
