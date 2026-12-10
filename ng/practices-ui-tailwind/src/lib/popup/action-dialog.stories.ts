import { DialogModule } from '@angular/cdk/dialog';

import { ChangeDetectionStrategy, Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { map, timer } from 'rxjs';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiDateInputDirective } from '../date-input/date-input.directive';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiInputDirective } from '../input/input.directive';
import { PuiActionDialogService } from './action-dialog.service';
import { PUIBE_DIALOG_ACTIONS, PUIBE_DIALOG_PRESETS } from './action-dialog.types';
import { PuiFlyoutService } from './flyout.service';

/* Component to open modals from buttons */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-launcher',
    template: ` <div class="flex flex-col gap-4">
            <button puiButton (click)="confirmation()">open confirmation</button>

            <button puiButton [clickCommand]="openConfirmDiscard">Click to open action UNSAVED CHANGES dialog</button>
            <button puiButton [clickCommand]="openConfirmDelete">Click to open action DELETE dialog</button>
            <button puiButton [clickCommand]="formDialogCommand">Click to open action FORM dialog</button>
        </div>

        <ng-template #formDlgTmpl>
            <form [formRoot]="personForm">
                <pui-form-field>
                    <label puiLabel>name</label>
                    <input puiInput type="text" [formField]="personForm.name" />
                </pui-form-field>

                <pui-form-field>
                    <label puiLabel>birthdate</label>
                    <input puiInput type="date" [formField]="personForm.birthdate" />
                </pui-form-field>
            </form>
        </ng-template>`,
    imports: [
        PuiButtonDirective,
        DialogModule,
        FormRoot,
        FormField,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiDateInputDirective,
    ],
})
class LaunchComponent {
    private readonly _actionDialog = inject(PuiActionDialogService);

    protected readonly formDlgTmpl = viewChild.required<TemplateRef<unknown>>('formDlgTmpl');

    protected readonly personForm = form(
        signal<{ name: string; birthdate: Date | null }>({ name: '', birthdate: null }),
        (path) => {
            required(path.birthdate);
        },
    );

    protected readonly formDialogCommand = this._actionDialog.createShowCommand<void>(() => ({
        title: 'Form dialog',
        actions: [PUIBE_DIALOG_ACTIONS.SAVE, PUIBE_DIALOG_ACTIONS.CANCEL],
        content: this.formDlgTmpl(),
    }));

    protected readonly openConfirmDelete = command.action(
        () => this._actionDialog.showAsync(PUIBE_DIALOG_PRESETS.confirmDelete(() => timer(1000).pipe(map(() => true)))),
        {
            status: {
                silent: true,
                successMessage: (result) =>
                    result === true ? 'Successfully deleted the item!' : 'Nothing was deleted.',
            },
        },
    );

    protected async confirmation() {
        const result = await this._actionDialog.showAsync<{ id: number }>({
            title: 'Do you read?',
            content: 'Please confirm that you read this.',
            actions: { CONFIRM: () => timer(1000).pipe(map(() => ({ id: 42 }))), CANCEL: false },
        });

        if (result) {
            await this._actionDialog.showAsync({
                title: 'And the result is...',
                content: result.id?.toString(),
                actions: [PUIBE_DIALOG_ACTIONS.OK],
            });
        }
    }

    protected openConfirmDiscard = () => {
        return this._actionDialog.showAsync(PUIBE_DIALOG_PRESETS.confirmDiscardUnsavedChanges(true));
    };
}

type Args = {};

const meta: Meta<Args> = {
    title: 'PUIBE/action-dialog',
    component: LaunchComponent,
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PuiButtonDirective],
            providers: [PuiFlyoutService],
        }),
    ],
    argTypes: {},
};

export default meta;
export const actionDialog: StoryObj = {};
