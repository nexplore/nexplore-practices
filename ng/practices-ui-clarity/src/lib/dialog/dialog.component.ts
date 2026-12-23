import {
    Component,
    EventEmitter,
    Inject,
    InjectionToken,
    Input,
    Optional,
    Output,
    ChangeDetectionStrategy,
} from '@angular/core';
import { isObservable } from 'rxjs';
import { finalize } from 'rxjs/operators';

import type { DialogAction, DialogOptions } from './model';
import { ClarityModule } from '@clr/angular';
import { PortalModule } from '@angular/cdk/portal';

export const DIALOG_OPTIONS = new InjectionToken<{}>('DialogOptions');

@Component({
    selector: 'puiclr-dialog',
    imports: [ClarityModule, PortalModule],
    templateUrl: './dialog.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: true,
})
export class DialogComponent {
    @Input()
    public title: string;

    @Input()
    public message: string;

    @Input()
    public actions: DialogAction[];

    @Input()
    public treatMessageAsHtml = false;

    @Output()
    public dismissed = new EventEmitter<void>();

    @Output()
    public completed = new EventEmitter<unknown>();

    public currentlyRunningAction?: DialogAction;

    public get opened() {
        return this.isOpened;
    }

    public set opened(value: boolean) {
        this.isOpened = value;
        if (value === false) {
            this.dismissed.emit();
        }
    }

    private isOpened = true;

    constructor(@Optional() @Inject(DIALOG_OPTIONS) options?: DialogOptions) {
        if (options) {
            this.title = options.title;
            this.message = options.message;
            this.actions = options.dialogActions;
            this.treatMessageAsHtml = options.treatMessageAsHtml;
        }
    }

    public onClick(action: DialogAction) {
        if (!action.handle) {
            this.completed.next(action);
        } else {
            const actionResult = action.handle();
            if (isObservable(actionResult)) {
                this.currentlyRunningAction = action;
                actionResult
                    .pipe(
                        finalize(() => {
                            this.currentlyRunningAction = null;
                        })
                    )
                    // eslint-disable-next-line rxjs/no-ignored-subscription -- the action is the caller's operation (e.g. a save request): it completes by itself and must not be cancelled when the dialog closes
                    .subscribe((result) => {
                        this.completed.next(result);
                    });
            } else {
                this.completed.next(actionResult);
            }
        }
    }

    public isBusy(action: DialogAction) {
        return this.currentlyRunningAction === action;
    }
}
