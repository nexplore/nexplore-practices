import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogAction, DialogService } from '@nexplore/practices-ui-clarity';
import { TranslateService } from '@ngx-translate/core';
import { timer } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
    selector: 'app-dialog-view',
    templateUrl: './dialog-view.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
})
export class DialogViewComponent {
    private readonly _destroyRef = inject(DestroyRef);

    private dialogService = inject(DialogService);
    private translateService = inject(TranslateService);

    public confirmDialogResponse: boolean | undefined;
    public confirmAsyncDialogResponse: boolean | undefined;
    public deletionConfirmDialogResponse: boolean | undefined;
    public deletionWithHtmlMessageConfirmDialogResponse: boolean | undefined;
    public chooseLanguageResponse: string | undefined;

    public openAlertDialog() {
        this.dialogService
            .alert('Restart required', 'After completing this action, you will need to restart your computer.', 'OK')
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public openAlertAsyncDialog() {
        this.dialogService
            .alertAsync(
                'Workflow completed',
                'The workflow is completed. You need to wait 3 seconds for this dialog to close.',
                () => timer(3000),
                'OK',
                'btn-success',
                true
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public openConfirmDialog() {
        this.dialogService
            .confirm('Confirmation', 'Do you really want to confirm this action?')
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response) => (this.confirmDialogResponse = response));
    }

    public openConfirmAsyncDialog() {
        this.dialogService
            .confirmAsync<boolean | number>('Confirmation', 'Do you really want wait 3 seconds?', () => timer(3000))
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response) => (this.confirmAsyncDialogResponse = response === 0));
    }

    public openDeletionConfirmDialog() {
        this.dialogService
            .confirm('Delete Confirmation', 'Do you really want to delete this?', 'Delete', 'Cancel', 'btn-danger')
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response) => (this.deletionConfirmDialogResponse = response));
    }

    public openDeletionWithHtmlMessageConfirmDialog() {
        this.dialogService
            .confirm(
                'Delete Confirmation',
                this.translateService.instant('Practices.DeleteConfirmationHtmlMessage', {
                    attentionLevel: 'careful',
                }),
                'Delete',
                'Cancel',
                'btn-danger',
                true
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response) => (this.deletionWithHtmlMessageConfirmDialogResponse = response));
    }

    public openChooseLanguageDialog() {
        const germanAction: DialogAction<string> = {
            class: 'btn-outline',
            label: 'German',
            handle: () => 'de',
        };

        const frenchAction: DialogAction<string> = {
            class: 'btn-primary',
            label: 'French',
            handle: () => 'fr',
        };

        const italianAction: DialogAction<string> = {
            class: 'btn-success',
            label: 'Italian',
            handle: () => 'it',
        };

        const englishAction: DialogAction<string> = {
            class: 'btn-danger',
            label: 'English',
            handle: () => 'en',
        };

        const detectLanguageAction: DialogAction<string> = {
            label: 'Detect',
            handle: () => timer(2000).pipe(map(() => 'glibberish')),
        };

        this.dialogService
            .showMessage(
                'Choose language',
                'Please select your display language',
                [germanAction, frenchAction, italianAction, englishAction, detectLanguageAction],
                false
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((response: string) => (this.chooseLanguageResponse = response));
    }
}
