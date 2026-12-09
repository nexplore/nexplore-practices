import { DialogConfig } from '@angular/cdk/dialog';
import { inject, Injectable, Injector, runInInjectionContext } from '@angular/core';
import { Command, command, CommandOptions, isCommand } from '@nexplore/practices-ng-commands';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom, map, merge, Observable } from 'rxjs';
import { ActionDialogComponent } from './action-dialog.component';
import {
    PuiActionDialogConfig,
    PuiActionDialogConfigUntyped,
    PUIBE_DIALOG_ACTIONS,
    PuiDialogActionsTemplates,
    PuiDialogActionTemplate,
} from './action-dialog.types';
import { PuiModalService } from './modal.service';

type PUIBE_DEFAULT_DIALOG_ACTION = (typeof PUIBE_DIALOG_ACTIONS)[keyof typeof PUIBE_DIALOG_ACTIONS];

type ValueOrGetter<T, TArgs> = T | ((args: TArgs) => T);

@Injectable({ providedIn: 'root' })
export class PuiActionDialogService {
    private readonly _modalService = inject(PuiModalService);
    private readonly _translate = inject(TranslateService);

    /**
     * Creates a command, that when executed, shows an dialog with a configurable message and a choice of actions,
     * which may be simple YES/NO choices, or actions with asynchronous commands.
     *
     * There is already a set of presets defined in the `PUIBE_DIALOG_PRESETS` constant.
     * Usage example:
     *
     * ```ts
     * deleteCommand = this.actionDialogService.createShowCommand(
     *     PUIBE_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
     * );
     * ```
     *
     * This method is a shorthand for using `command.action`, for example:
     * ```ts
     * deleteCommand = command.action(() => this.actionDialogService.showAsync(
     *    PUIBE_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
     * ), {silent: true});
     * ```
     * Notice the `silent` option, which is prevents the loading spinner to overlay the dialog. The action-dialog itself already handles loading and error states!
     */
    createShowCommand<TArgs = void>(
        actionConfig: ValueOrGetter<PuiActionDialogConfigUntyped, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, PUIBE_DEFAULT_DIALOG_ACTION>, TArgs>,
    ): Command<TArgs, PUIBE_DEFAULT_DIALOG_ACTION>;
    createShowCommand<
        TArgs,
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs> = typeof PUIBE_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TArgs> = TActionTemplates[keyof TActionTemplates],
    >(
        actionConfig: ValueOrGetter<PuiActionDialogConfig<TAction, TResult, TActionTemplates, TArgs>, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, TResult>, TArgs>,
    ): Command<TArgs, TResult>;
    createShowCommand<
        TArgs,
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs> = typeof PUIBE_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TArgs> = TActionTemplates[keyof TActionTemplates],
    >(
        actionConfig: ValueOrGetter<PuiActionDialogConfig<TAction, TResult, TActionTemplates, TArgs>, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, TResult>, TArgs>,
    ): Command<TArgs, TResult> {
        const getActionConfig = typeof actionConfig === 'function' ? actionConfig : () => actionConfig;
        const getDialogConfig = typeof dialogConfig === 'function' ? dialogConfig : () => dialogConfig;
        const injector = inject(Injector);
        return command.action<TArgs, TResult>(
            (args) =>
                runInInjectionContext(injector, () =>
                    this.showAsync<TResult, TActionTemplates, TAction, TArgs>(getActionConfig(args), {
                        data: args,
                        ...getDialogConfig(args),
                    }),
                ),
            { status: { silent: true }, ...commandConfig },
        );
    }

    /** Shows an dialog with a configurable message and a choice of actions,
     * which may be simple YES/NO choices, or actions with asynchronous commands.
     *
     * There is already a set of presets defined in the `PUIBE_DIALOG_PRESETS` constant.
     * Usage example:
     *
     * ```ts
     * onDelete = async (): Promise<void> => {
     *   const result = await this.actionDialogService.showAsync(
     *     PUIBE_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
     *   );
     *
     *   if (result) {
     *     // Do something with result...
     *     this.statusService.showSuccessMessage(`The item ${result.name} was deleted!`);
     *
     *     this.navigateBackToList()
     *   }
     * }
     * ```
     */
    showAsync<TDialogData = unknown>(
        actionConfig: PuiActionDialogConfig<
            PUIBE_DEFAULT_DIALOG_ACTION,
            PUIBE_DEFAULT_DIALOG_ACTION,
            typeof PUIBE_DIALOG_ACTIONS,
            TDialogData,
            PUIBE_DEFAULT_DIALOG_ACTION[]
        >,
        dialogConfig?: DialogConfig<TDialogData, PUIBE_DEFAULT_DIALOG_ACTION>,
    ): Promise<PUIBE_DEFAULT_DIALOG_ACTION>;
    showAsync<
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TDialogData> = typeof PUIBE_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TDialogData> = TActionTemplates[keyof TActionTemplates],
        TDialogData = unknown,
    >(
        actionConfig: PuiActionDialogConfig<TAction, TResult, TActionTemplates, TDialogData>,
        dialogConfig?: DialogConfig<TDialogData, TResult>,
    ): Promise<TResult>;

    async showAsync<
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TDialogData> = typeof PUIBE_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TDialogData> = TActionTemplates[keyof TActionTemplates],
        TDialogData = unknown,
    >(
        actionConfig: PuiActionDialogConfig<TAction, TResult, TActionTemplates, TDialogData>,
        dialogConfig?: DialogConfig<TDialogData, TResult>,
    ): Promise<TResult> {
        const dialogRef = this._modalService.open<TResult, ActionDialogComponent<TAction, TDialogData>, TDialogData>(
            ActionDialogComponent,
            dialogConfig,
        );
        const componentRef = dialogRef.componentRef;
        const component = dialogRef.componentInstance;

        if (componentRef) {
            componentRef.setInput('command', actionConfig.command ?? ((action: TAction) => action));

            if (actionConfig.hideCloseButton !== undefined) {
                componentRef.setInput('hideCloseButton', actionConfig.hideCloseButton);
            }

            if (actionConfig.actions instanceof Array) {
                componentRef.setInput('actions', actionConfig.actions);
            } else if (typeof actionConfig.actions === 'object') {
                const templateMap = (actionConfig.actionTemplates ?? PUIBE_DIALOG_ACTIONS) as unknown as Record<
                    string,
                    Partial<TAction> | undefined
                >;
                const built = Object.entries(actionConfig.actions).map(([key, action]) => {
                    const base = templateMap[key] || {};
                    return {
                        ...base,
                        command: typeof action === 'function' || isCommand(action) ? action : () => action,
                    } as unknown as TAction;
                });
                componentRef.setInput('actions', built);
            }

            if (actionConfig.title) {
                componentRef.setInput('title', actionConfig.title);
            } else if (actionConfig.titleKey) {
                componentRef.setInput('title', this._translate.instant(actionConfig.titleKey));
            }

            if (actionConfig.subtitle) {
                componentRef.setInput('subtitle', actionConfig.subtitle);
            } else if (actionConfig.subtitleKey) {
                componentRef.setInput('subtitle', this._translate.instant(actionConfig.subtitleKey));
            }

            if (actionConfig.content) {
                componentRef.setInput('content', actionConfig.content);
            } else if (actionConfig.contentKey) {
                componentRef.setInput('content', this._translate.instant(actionConfig.contentKey));
            }

            if (actionConfig.contentInputs) {
                componentRef.setInput('contentInputs', actionConfig.contentInputs);
            }
        }

        const allCommands: Command<any, any>[] = component?.allCommands() ?? [];

        const closeAction = component?.actions().find((a) => a.representsDialogClose);
        if (closeAction) {
            dialogRef.closed.subscribe(() => {
                // Cancel all running commands
                allCommands.forEach((cmd) => {
                    if (closeAction.command && cmd !== closeAction.command && cmd.busy) {
                        cmd.cancel();
                    }
                });

                // Trigger the cancel command
                if (isCommand(closeAction.command)) {
                    closeAction.command.trigger();
                } else {
                    component?.command()?.trigger(closeAction);
                }
            });
        } else {
            dialogRef.disableClose = true;
        }

        // Resolve with the first result of any command, or reject with the first error if `errorClosesDialog` is set
        const errors$ = actionConfig.errorClosesDialog
            ? allCommands.map((cmd) =>
                  cmd.error$.pipe(
                      map((err: unknown) => {
                          throw err;
                      }),
                  ),
              )
            : [];

        const result = await firstValueFrom(
            merge(...allCommands.map((cmd) => cmd.result$ as Observable<TResult>), ...errors$),
        );

        dialogRef.close(result);

        return result;
    }
}
