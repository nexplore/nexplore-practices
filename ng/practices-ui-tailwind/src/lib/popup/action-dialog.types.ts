import { TemplateRef, Type } from '@angular/core';
import type { CommandInput, CommandOptions } from '@nexplore/practices-ng-commands';
import { Variant } from '../button/button.directive';

export type DialogAction<TAction> = TAction & { command?: CommandInput<void, any> };

export type DialogContent = string | TemplateRef<unknown> | Type<unknown>;

export interface PuiDialogActionTemplate<TResult = any, TArgs = void> {
    label?: string;
    labelKey?: string;
    primary?: boolean;
    variant?: Variant;
    command?: CommandInput<TArgs, TResult>;
    /** Applied when the dialog creates the command in its own injection context. */
    commandOptions?: CommandOptions<TArgs>;
    representsDialogClose?: boolean;
}

export type PuiDialogActionsTemplates<TResult = unknown, TArgs = void> = {
    [key: string]: PuiDialogActionTemplate<TResult, TArgs>;
};
export const PUI_DIALOG_ACTIONS = {
    SAVE: { labelKey: 'Practices.Labels_Save', primary: true },
    CONFIRM: { labelKey: 'Practices.Labels_Confirm', primary: true },
    CREATE: { labelKey: 'Practices.Labels_Create', primary: true },
    DELETE: { labelKey: 'Practices.Labels_Delete', primary: true },
    DISCARD_CHANGES: { labelKey: 'Practices.Labels_DiscardChanges', primary: true },
    OK: { labelKey: 'Practices.Labels_Ok' },
    CANCEL: { labelKey: 'Practices.Labels_Cancel', representsDialogClose: true },
    YES: { labelKey: 'Practices.Labels_Yes' },
    NO: { labelKey: 'Practices.Labels_No' },
} satisfies PuiDialogActionsTemplates;

export type PuiDialogActionMap<
    TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs>,
    TResult,
    TArgs = void,
> = {
    [key in keyof TActionTemplates]?: CommandInput<TArgs, TResult> | TResult | false;
};

export type PuiDialogActionMapUntyped = {
    [key: string | symbol | number]: CommandInput<any, any> | unknown;
};

export type PuiActionDialogConfigBasics = {
    title?: DialogContent;

    /**
     * A translation key for the title
     */
    titleKey?: string;

    /** Subtitle can be either a string, an `ng-template`, or an Component type.
     *
     * If a template or component is used, you can pass data to it using the CDKs `DialogConfig.data` parameter passed to the `PuiActionDialogService.showAsync` method.
     */
    subtitle?: DialogContent;

    /**
     * A translation key for the subtitle text
     */
    subtitleKey?: string;

    /** Content can be either a string, an `ng-template`, or an Component type.
     *
     * If a template or component is used, you can pass data to it using the CDKs `DialogConfig.data` parameter passed to the `PuiActionDialogService.showAsync` method.
     */
    content?: DialogContent;

    /**
     * Data to pass to the content component as inputs or template as implicit context.
     */
    contentInputs?: unknown;

    /**
     * A translation key for the content text
     */
    contentKey?: string;

    /** If `true`, when an error occurs, the dialog gets closed and the error gets rethrown. */
    errorClosesDialog?: boolean;

    /** If `true`, hides the small close icon-button  */
    hideCloseButton?: boolean;
};

export type PuiActionDialogConfigUntyped = PuiActionDialogConfigBasics & {
    actionTemplates?: PuiDialogActionsTemplates;

    actions?: PuiDialogActionMapUntyped | PuiDialogActionTemplate<any, any>[];

    command?: CommandInput<any, any>;
};

export interface PuiActionDialogConfig<
    TAction extends PuiDialogActionTemplate<TResult, TArgs>,
    TResult,
    TActionTemplates extends PuiDialogActionsTemplates<TResult, TArgs> = typeof PUI_DIALOG_ACTIONS,
    TArgs = void,
    TActions = TAction[] | PuiDialogActionMap<TActionTemplates, TResult, TArgs>,
> extends PuiActionDialogConfigBasics {
    /**
     * Defintion for the button actions visual representation
     */
    actionTemplates?: TActionTemplates;

    actions?: TActions;

    command?: CommandInput<TAction, TResult>;
}

export const PUI_DIALOG_PRESETS = {
    confirmDelete: <TResult, TArgs = void>(
        deleteAction: CommandInput<TArgs, TResult>,
        overrideConfig?: Partial<PuiActionDialogConfigBasics>
    ): NoInfer<
        PuiActionDialogConfig<
            typeof PUI_DIALOG_ACTIONS.DELETE | typeof PUI_DIALOG_ACTIONS.CANCEL,
            TResult | false,
            typeof PUI_DIALOG_ACTIONS,
            TArgs
        >
    > => {
        const confirm = {
            ...PUI_DIALOG_ACTIONS.DELETE,
            command: deleteAction,
            commandOptions: { status: { statusCategory: 'action-delete' } },
        } satisfies PuiDialogActionTemplate<TResult, TArgs>;
        const cancel = { ...PUI_DIALOG_ACTIONS.CANCEL, command: () => false };
        return {
            actions: [confirm, cancel],
            titleKey: 'Practices.Labels_Delete',
            contentKey: 'Practices.Labels_DeletePrompt',
            ...overrideConfig,
        };
    },

    confirmDiscardUnsavedChanges: <TResult, TArgs = void>(
        discardAction: CommandInput<TArgs, TResult> | TResult,
        overrideConfig?: Partial<PuiActionDialogConfigBasics>
    ): NoInfer<
        PuiActionDialogConfig<
            typeof PUI_DIALOG_ACTIONS.DISCARD_CHANGES | typeof PUI_DIALOG_ACTIONS.CANCEL,
            TResult | false,
            typeof PUI_DIALOG_ACTIONS,
            TArgs
        >
    > => ({
        actions: { DISCARD_CHANGES: discardAction, CANCEL: false },
        titleKey: 'Practices.Labels_DiscardChanges',
        contentKey: 'Practices.Labels_DiscardChangesPrompt',
        ...overrideConfig,
    }),
};
