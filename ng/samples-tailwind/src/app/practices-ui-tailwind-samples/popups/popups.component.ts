import { PuiStatusHubComponent } from '@nexplore/practices-ui-tailwind/status';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { StatusService } from '@nexplore/practices-ui';
import {
    PuiActionDialogConfig,
    PuiActionDialogService,
    PUI_DIALOG_ACTIONS,
    PUI_DIALOG_PRESETS,
    PuiDialogActionMap,
    PuiFlyoutService,
    PuiModalService,
} from '@nexplore/practices-ui-tailwind';
import { PuiTeaserComponent } from '@nexplore/practices-ui-tailwind/portal';
import { map, timer } from 'rxjs';

import { AppFlyoutComponent } from './flyout.component';
import { AppModalTableComponent } from './modal-table.component';
import { AppModalComponent } from './modal.component';

@Component({
    standalone: true,
    selector: 'app-popups',
    templateUrl: 'popups.component.html',
    imports: [PuiStatusHubComponent, PuiTeaserComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'flex flex-col gap-4' },
})
export class AppPopupsComponent {
    private readonly _modalService = inject(PuiModalService);
    private readonly _flyoutService = inject(PuiFlyoutService);
    private readonly _actionDialog = inject(PuiActionDialogService);
    private readonly _status = inject(StatusService);

    @ViewChild('openFlyoutButton', { read: ElementRef<HTMLElement>, static: true })
    protected flyoutButtonRef: ElementRef<HTMLElement>;

    openConfirmDelete = this._actionDialog.createShowCommand(
        PUI_DIALOG_PRESETS.confirmDelete((args: { specialNumber: number }) =>
            timer(1000).pipe(
                map(() => {
                    this._status.showSuccessMessage(
                        `Additional message, passed in argument was ${args?.specialNumber}`,
                    );
                    return true;
                }),
            ),
        ),
    );

    openConfirmDiscard = this._actionDialog.createShowCommand(
        PUI_DIALOG_PRESETS.confirmDiscardUnsavedChanges(true),
        {},
    );

    openModal(): void {
        const ref = this._modalService.open(AppModalComponent, {
            data: { name: 'diamonds' },
        });

        ref.closed.subscribe((data) => console.log('Closed with data', data));
    }

    openModalTable(): void {
        this._modalService.open(AppModalTableComponent);
    }

    openFlyout(): void {
        this._flyoutService.open(
            AppFlyoutComponent,
            {
                data: { name: 'rubies' },
                showArrowTips: true,
            },
            this.flyoutButtonRef.nativeElement,
        );
    }

    openConfirmCustom = async () => {
        // Call dialog with simple yes/no choice
        const choice = await this._actionDialog.showAsync({
            actions: [PUI_DIALOG_ACTIONS.YES, PUI_DIALOG_ACTIONS.NO],
            title: 'Did you know?',
            content: 'You can use your own text and action configurations.',
        });

        if (choice === PUI_DIALOG_ACTIONS.YES) {
            // Async handler with custom (boolean) result
            const he_already_knew = await this._actionDialog.showAsync<boolean>({
                actions: { YES: true, NO: () => timer(1500).pipe(map(() => false)) },
                title: 'But did you know...',
                content: 'You can easily run asynchronous actions and return custom results? Click NEIN, to find out.',
            });

            if (he_already_knew) {
                this._status.showSuccessMessage('Well, then you already know everything it seems. Good luck to you!');
                return;
            }
        }

        // Create a custom button template
        const customActionsTemplate = {
            THROW_ERROR: { label: 'Throw error' },
            RETURN_SUCCESS: { label: 'Calculate answer', primary: true },
            CANCEL: PUI_DIALOG_ACTIONS.CANCEL,
        };

        // Define a preset function (This is basically how the default `PUI_DIALOG_PRESETS` are defined)
        const customActionDialogPreset = <TResult>(
            actions: PuiDialogActionMap<typeof customActionsTemplate, TResult>,
        ): PuiActionDialogConfig<
            | typeof customActionsTemplate.THROW_ERROR
            | typeof customActionsTemplate.RETURN_SUCCESS
            | typeof customActionsTemplate.CANCEL,
            TResult | false,
            typeof customActionsTemplate // <-- Alternatively, you can leave this type parameter empty, and it will use the default `PUI_DIALOG_ACTIONS`
        > => ({
            actions: { ...actions, CANCEL: false }, // Cancel directly returns false
            actionTemplates: customActionsTemplate,
            title: 'Everything is possible',
            content:
                'This action dialog can do everything you need, custom buttons, custom texts, and do you want to know, what else it can do?',
        });

        const result = await this._actionDialog.showAsync(
            customActionDialogPreset({
                // Notice the possibility to use commands here
                RETURN_SUCCESS: () => timer(4500).pipe(map(() => ({ answer: '42' }))),
                THROW_ERROR: () =>
                    timer(500).pipe(
                        map(() => {
                            throw new Error('Told you so, there you have your error!');
                        }),
                    ),
            }),
        );

        if (result) {
            await this._actionDialog.showAsync(
                {
                    actions: { OK: () => timer(500) },
                    title: 'The answer to everything',
                    // eslint-disable-next-line @typescript-eslint/no-use-before-define
                    content: AnswerToEverythingComponent,
                },
                {
                    data: result,
                },
            );
        }
    };

    openConfirmNoContent = async () => {
        await this._actionDialog.showAsync({
            actions: [PUI_DIALOG_ACTIONS.OK],
            title: 'I only have a title!',
        });
    };
}

// eslint-disable-next-line @typescript-eslint/no-use-before-define
@Component({
    standalone: true,
    selector: 'app-answer-to-everything',
    template: `<p>You might have guessed it, the answer is:</p>
        <h3>{{ data?.answer ?? 'ERROR' }}</h3>`,
})
class AnswerToEverythingComponent {
    data = inject<{ answer: string }>(DIALOG_DATA);
}
