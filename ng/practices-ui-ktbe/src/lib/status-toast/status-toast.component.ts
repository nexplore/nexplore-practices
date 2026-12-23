import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, inject, Input, Output, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { PuiFormularInvalidError } from '@nexplore/practices-ng-forms';
import { StatusError, StatusEventExt } from '@nexplore/practices-ui';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { PuibeExpansionPanelComponent } from '../expansion-panel/expansion-panel.component';
import { IconDirection, IconSize } from '../icons/icon.interface';
import { PuibeToastComponent } from '../toast/toast.component';

export type StatusTemplateContext<TError = StatusError> = {
    $implicit: StatusEventExt<TError>;
};

@Component({
    selector: 'puibe-status-toast',
    standalone: true,
    templateUrl: './status-toast.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PuibeToastComponent, NgTemplateOutlet, PuibeExpansionPanelComponent, TranslatePipe],
})
export class PuibeStatusToastComponent {
    private _translate = inject(TranslateService);

    public readonly IconSize = IconSize;
    public readonly IconDirection = IconDirection;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    @Input() public status: StatusEventExt & { error?: any; dismiss?: () => void };

    @Input() public errorTemplate: TemplateRef<StatusTemplateContext>;

    @Output() public dismissed = new EventEmitter<void>();

    public showDetails = false;

    public onDismiss(): void {
        if (this.status?.dismiss) {
            this.status?.dismiss();
        }

        this.dismissed.emit();
    }

    public getSuccessMessage(ev: StatusEventExt) {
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

    protected isFormularInvalidError(error: unknown): error is PuiFormularInvalidError {
        return error instanceof PuiFormularInvalidError;
    }

    private isDialogCloseResult(ev: StatusEventExt) {
        return (
            typeof ev.result === 'object' &&
            (ev.result as { representsDialogClose?: unknown } | null)?.representsDialogClose
        );
    }
}
