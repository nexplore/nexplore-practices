import { DialogConfig } from '@angular/cdk/dialog';
import { inject, Injectable, Injector, runInInjectionContext } from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { Command, command, CommandOptions, isCommand, isTriggerAborted } from '@nexplore/practices-ng-commands';
import { injectLabel } from '../labels/labels';
import { exhaustMap, filter, firstValueFrom, map, merge } from 'rxjs';
import { ActionDialogComponent } from './action-dialog.component';
import {
    PuiActionDialogConfig,
    PuiActionDialogConfigUntyped,
    PUI_DIALOG_ACTIONS,
    PuiDialogActionsTemplates,
    PuiDialogActionTemplate,
} from './action-dialog.types';
import { PuiModalService } from './modal.service';

type PUI_DEFAULT_DIALOG_ACTION = (typeof PUI_DIALOG_ACTIONS)[keyof typeof PUI_DIALOG_ACTIONS];

type ValueOrGetter<T, TArgs> = T | ((args: TArgs) => T);

let nextDialogId = 0;

@Injectable({ providedIn: 'root' })
export class PuiActionDialogService {
    private readonly _modalService = inject(PuiModalService);
    private readonly _label = injectLabel();

    /**
     * Creates a command, that when executed, shows an dialog with a configurable message and a choice of actions,
     * which may be simple YES/NO choices, or actions with asynchronous commands.
     *
     * There is already a set of presets defined in the `PUI_DIALOG_PRESETS` constant.
     * Usage example:
     *
     * ```ts
     * deleteCommand = this.actionDialogService.createShowCommand(
     *     PUI_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
     * );
     * ```
     *
     * This method is a shorthand for using `command.action`, for example:
     * ```ts
     * deleteCommand = command.action(() => this.actionDialogService.showAsync(
     *    PUI_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
     * ), {silent: true});
     * ```
     * Notice the `silent` option, which is prevents the loading spinner to overlay the dialog. The action-dialog itself already handles loading and error states!
     */
    createShowCommand<TArgs = void>(
        actionConfig: ValueOrGetter<PuiActionDialogConfigUntyped, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, PUI_DEFAULT_DIALOG_ACTION>, TArgs>
    ): Command<TArgs, PUI_DEFAULT_DIALOG_ACTION>;
    createShowCommand<
        TArgs,
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs> = typeof PUI_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TArgs> = TActionTemplates[keyof TActionTemplates],
    >(
        actionConfig: ValueOrGetter<PuiActionDialogConfig<TAction, TResult, TActionTemplates, TArgs>, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, TResult>, TArgs>
    ): Command<TArgs, TResult>;
    createShowCommand<
        TArgs,
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs> = typeof PUI_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TArgs> = TActionTemplates[keyof TActionTemplates],
    >(
        actionConfig: ValueOrGetter<PuiActionDialogConfig<TAction, TResult, TActionTemplates, TArgs>, TArgs>,
        commandConfig?: CommandOptions<TArgs>,
        dialogConfig?: ValueOrGetter<DialogConfig<TArgs, TResult>, TArgs>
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
                    })
                ),
            { status: { silent: true }, ...commandConfig }
        );
    }

    /** Shows an dialog with a configurable message and a choice of actions,
     * which may be simple YES/NO choices, or actions with asynchronous commands.
     *
     * There is already a set of presets defined in the `PUI_DIALOG_PRESETS` constant.
     * Usage example:
     *
     * ```ts
     * onDelete = async (): Promise<void> => {
     *   const result = await this.actionDialogService.showAsync(
     *     PUI_DIALOG_PRESETS.confirmDelete(() => this.someApiProxy.deleteSomething(id))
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
            PUI_DEFAULT_DIALOG_ACTION,
            PUI_DEFAULT_DIALOG_ACTION,
            typeof PUI_DIALOG_ACTIONS,
            TDialogData,
            PUI_DEFAULT_DIALOG_ACTION[]
        >,
        dialogConfig?: DialogConfig<TDialogData, PUI_DEFAULT_DIALOG_ACTION>
    ): Promise<PUI_DEFAULT_DIALOG_ACTION>;
    showAsync<
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TDialogData> = typeof PUI_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TDialogData> = TActionTemplates[keyof TActionTemplates],
        TDialogData = unknown,
    >(
        actionConfig: PuiActionDialogConfig<TAction, TResult, TActionTemplates, TDialogData>,
        dialogConfig?: DialogConfig<TDialogData, TResult>
    ): Promise<TResult>;

    async showAsync<
        TResult,
        TActionTemplates extends PuiDialogActionsTemplates<TResult, TDialogData> = typeof PUI_DIALOG_ACTIONS,
        TAction extends PuiDialogActionTemplate<TResult, TDialogData> = TActionTemplates[keyof TActionTemplates],
        TDialogData = unknown,
    >(
        actionConfig: PuiActionDialogConfig<TAction, TResult, TActionTemplates, TDialogData>,
        dialogConfig?: DialogConfig<TDialogData, TResult>
    ): Promise<TResult | undefined> {
        const id = dialogConfig?.id ?? `pui-action-dialog-${nextDialogId++}`;
        const title = actionConfig.title || (actionConfig.titleKey && this._label(actionConfig.titleKey));
        const content = actionConfig.content || (actionConfig.contentKey && this._label(actionConfig.contentKey));
        // A template may contain its own structure. Only simple text serves as the default description.
        const prompt = typeof content === 'string' && content ? id + '-prompt' : null;
        const name = title ? id + '-title' : prompt;
        const dialogRef = this._modalService.open<TResult, ActionDialogComponent<TAction, TDialogData>, TDialogData>(
            ActionDialogComponent,
            {
                ...dialogConfig,
                id,
                ariaLabelledBy: dialogConfig?.ariaLabelledBy ?? (dialogConfig?.ariaLabel ? null : name),
                ariaDescribedBy: dialogConfig?.ariaDescribedBy ?? (title ? prompt : null),
            }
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
                const templateMap = (actionConfig.actionTemplates ?? PUI_DIALOG_ACTIONS) as unknown as Record<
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

            if (title) componentRef.setInput('title', title);

            if (actionConfig.subtitle) {
                componentRef.setInput('subtitle', actionConfig.subtitle);
            } else if (actionConfig.subtitleKey) {
                componentRef.setInput('subtitle', this._label(actionConfig.subtitleKey));
            }

            if (content) componentRef.setInput('content', content);

            if (actionConfig.contentInputs) {
                componentRef.setInput('contentInputs', actionConfig.contentInputs);
            }
        }

        const fallback = component?.command();
        if (!component || !fallback) {
            dialogRef.close();
            throw new Error('Action dialog could not initialize its commands');
        }
        const closeAction = component.actions().find((action) => action.representsDialogClose);
        if (!closeAction) dialogRef.disableClose = true;

        const trigger = (action: TAction, abortSignal?: AbortSignal): Promise<TResult | undefined> =>
            isCommand<TDialogData, TResult>(action.command)
                ? action.command.triggerAsync(component.data, { abortSignal })
                : fallback.triggerAsync(action, { abortSignal });

        // Follow only the run started by this dialog. A shared command may also be run elsewhere.
        const controller = new AbortController();
        let cancelling: Promise<TResult | undefined> | undefined;
        const attempts = outputToObservable(component.selected).pipe(
            exhaustMap(async (action) => {
                const run = trigger(action, controller.signal);
                if (action === closeAction) cancelling = run;
                try {
                    const result = await run;
                    return isTriggerAborted(run) ? null : { result };
                } catch (error) {
                    // The command reports its error through its status and error stream. Allow another attempt.
                    return actionConfig.errorClosesDialog ? { error } : null;
                } finally {
                    cancelling = undefined;
                }
            }),
            filter((outcome) => outcome !== null)
        );
        const dismissed = dialogRef.closed.pipe(map((value) => ({ dismissed: value, cancelling })));
        const outcome = await firstValueFrom(merge(attempts, dismissed));
        if ('dismissed' in outcome) {
            if (outcome.cancelling) return outcome.cancelling;
            controller.abort();
            return closeAction ? trigger(closeAction) : outcome.dismissed;
        }
        // firstValueFrom unsubscribed from closed before this programmatic close.
        if ('error' in outcome) {
            dialogRef.close();
            throw outcome.error;
        }
        dialogRef.close(outcome.result);
        return outcome.result;
    }
}
