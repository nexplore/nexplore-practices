import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, TemplateRef, input, output } from '@angular/core';
import { PuiFormularInvalidError } from '@nexplore/practices-ng-forms';
import { StatusError, StatusEventExt } from '@nexplore/practices-ng-status';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PuiExpansionPanelComponent } from '../expansion-panel/expansion-panel.component';
import { PuiToastComponent } from '../toast/toast.component';

export type StatusTemplateContext<TError = StatusError> = {
    $implicit: StatusEventExt<TError>;
};

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-status-toast',
    templateUrl: './status-toast.component.html',
    imports: [PuiToastComponent, NgTemplateOutlet, PuiExpansionPanelComponent, TranslateModule],
    host: { class: 'pui-status-toast' },
})
export class PuiStatusToastComponent {
    private readonly _translate = inject(TranslateService);

    readonly status = input<StatusEventExt | undefined>(undefined);

    readonly errorTemplate = input<TemplateRef<StatusTemplateContext> | undefined | null>(undefined);

    readonly dismissed = output<void>();

    onDismiss(): void {
        const status = this.status();
        status?.dismiss?.();

        this.dismissed.emit();
    }

    protected getSuccessMessage(ev: StatusEventExt) {
        if (typeof ev.success === 'string') {
            return ev.success;
        }

        if (ev.statusCategory && ev.result !== false && false === this.isDialogCloseResult(ev)) {
            // Notice the special check for result !== `false` which is the equivalent of an cancelled action, for example dialog cancel.
            switch (ev.statusCategory) {
                case 'action-delete':
                    return this._translate.instant('Practices.Labels_Status_Action_Delete_Success');
                case 'action-save':
                    return this._translate.instant('Practices.Labels_Status_Action_Save_Success');
            }
        }

        return '';
    }

    protected getErrorMessage(error: StatusError): unknown {
        if (typeof error === 'object' && error !== null && 'message' in error && error.message != null) {
            return error.message;
        }
        return error;
    }

    protected getErrorStack(error: StatusError): string | undefined {
        if (typeof error === 'object' && error !== null && 'stack' in error && typeof error.stack === 'string') {
            return error.stack;
        }
        return undefined;
    }

    protected isFormularInvalidError(error: unknown): error is PuiFormularInvalidError {
        return error instanceof PuiFormularInvalidError;
    }

    private isDialogCloseResult(ev: StatusEventExt) {
        return (
            typeof ev.result === 'object' &&
            ev.result !== null &&
            'representsDialogClose' in ev.result &&
            !!ev.result.representsDialogClose
        );
    }
}
