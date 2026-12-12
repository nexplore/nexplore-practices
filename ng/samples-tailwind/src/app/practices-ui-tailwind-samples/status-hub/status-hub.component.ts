import { PuiStatusHubComponent, PuiErrorStatusDirective } from '@nexplore/practices-ui-tailwind/status';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { command } from '@nexplore/practices-ng-commands';
import { StatusCategory, StatusService } from '@nexplore/practices-ui';
import {
    PuiButtonDirective,
    PuiExpansionPanelComponent,
    PuiFormFieldComponent,
    PuiLabelDirective,
    PuiComboboxComponent,
    PuiToastComponent,
} from '@nexplore/practices-ui-tailwind';
import { BehaviorSubject, map, merge, Observable, takeWhile, timer } from 'rxjs';
import { AppComponent } from '../../app.component';

@Component({
    selector: 'pui-status-hub-story',
    standalone: true,
    templateUrl: './status-hub.component.html',
    imports: [
        RouterLink,
        PuiButtonDirective,
        PuiStatusHubComponent,
        PuiErrorStatusDirective,
        PuiExpansionPanelComponent,
        PuiFormFieldComponent,
        PuiComboboxComponent,
        PuiToastComponent,
        PuiLabelDirective,
    ],
})
export class StatusHubComponent implements OnDestroy {
    private appComponent = inject(AppComponent);

    Error = Error;

    statusService = inject(StatusService);

    busyS = new BehaviorSubject<boolean>(false);

    categories = ['query', 'query-list', 'action', 'action-save', 'action-delete'];
    readonly statusCategory = signal<unknown>(null);

    simpleCommand = command.action(() => timer(3000));
    successCommand = command.action(() => timer(1000), { status: { successMessage: 'Yeah it worked!' } });
    blockingCommand = command.action(() => timer(4000), { status: { blocking: true } });
    msgCommand = command.action(() => timer(6000), { status: { progressMessage: 'Please wait...' } });
    blockingMsgCommand = command.action(() => timer(6000), {
        status: {
            blocking: true,
            progressMessage: 'Please wait...',
            successMessage: 'The long blocking operation is finally finished!',
        },
    });
    errorCommand = command.action(() => {
        throw new Error('I threw immedeately! ' + Math.random());
    });
    saveCommand = command.action(() => timer(6000));
    deleteCommand = command.actionDelete(() => timer(6000));
    errorAsyncCommand = command.action(() =>
        timer(1000).pipe(
            map((_) => {
                throw new Error('Here is your error!');
            }),
        ),
    );

    constructor() {
        const appComponent = this.appComponent;

        appComponent.overrideStatusHub = true;
    }

    ngOnDestroy(): void {
        this.appComponent.overrideStatusHub = false;
    }

    genError(): void {
        this.statusService
            .registerQuery(
                new Observable((s) => {
                    setTimeout(() => s.error(new Error('Test error 1')), 100);
                }),
            )
            .subscribe();
    }

    genSuccess(): void {
        this.statusService
            .registerAction(
                new Observable((s) => {
                    setTimeout(() => s.complete(), 3000);
                }),
                'YES IT WORKED',
            )
            .subscribe();
    }

    registerQuery(): void {
        this.statusService
            .registerQuery(timer(15000), {
                statusCategory: (this.statusCategory() ?? undefined) as StatusCategory | undefined,
            })
            .subscribe();
    }

    toggleBusy(): void {
        this.busyS.next(!this.busyS.value);
        if (this.busyS.value) {
            this.statusService.registerQuery(this.busyS.asObservable().pipe(takeWhile((b) => b))).subscribe();
        }
    }

    toggleBusyWithMessage(): void {
        this.busyS.next(!this.busyS.value);
        if (this.busyS.value) {
            this.statusService
                .registerQuery(this.busyS.asObservable().pipe(takeWhile((b) => b)), {
                    progressMessage: 'Loading something...',
                })
                .subscribe();
        }
    }

    toggleBusyBlocking(): void {
        this.statusService
            .registerQuery(timer(15000), {
                blocking: true,
                progressMessage: merge(
                    timer(6000).pipe(map(() => 'Please wait...')),
                    timer(9000).pipe(map(() => 'Just a little bit...')),
                    timer(12000).pipe(map(() => 'Really, we are almost almost properly there now! Probably...')),
                ),
            })
            .subscribe();
    }
}
