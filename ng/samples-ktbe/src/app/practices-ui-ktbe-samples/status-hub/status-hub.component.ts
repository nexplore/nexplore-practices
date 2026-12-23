import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { LegacyCommand, StatusCategory, StatusService } from '@nexplore/practices-ui';
import {
    PracticesKtbeDefaultModule,
    PuibeButtonDirective,
    PuibeErrorStatusDirective,
    PuibeExpansionPanelComponent,
    PuibeFormFieldComponent,
    PuibeLabelDirective,
    PuibeSelectDirective,
    PuibeStatusHubComponent,
    PuibeToastComponent,
} from '@nexplore/practices-ui-ktbe';
import { NgSelectModule } from '@ng-select/ng-select';
import { BehaviorSubject, map, merge, Observable, takeWhile, timer } from 'rxjs';
import { AppComponent } from '../../app.component';

@Component({
    selector: 'puibe-status-hub-story',
    standalone: true,
    templateUrl: './status-hub.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        PracticesKtbeDefaultModule,
        PuibeButtonDirective,
        PuibeStatusHubComponent,
        PuibeErrorStatusDirective,
        PuibeExpansionPanelComponent,
        PuibeFormFieldComponent,
        PuibeSelectDirective,
        PuibeToastComponent,
        PuibeLabelDirective,
        NgSelectModule,
        FormsModule,
    ],
})
export class StatusHubComponent implements OnDestroy {
    private readonly _destroyRef = inject(DestroyRef);

    private appComponent = inject(AppComponent);

    public Error = Error;

    public statusService = inject(StatusService);

    public busyS = new BehaviorSubject<boolean>(false);

    public categories = ['query', 'query-list', 'action', 'action-save', 'action-delete'];
    public statusCategory: StatusCategory;

    public simpleCommand = LegacyCommand.create(() => {
        return timer(3000);
    });
    public successCommand = LegacyCommand.create(
        () => {
            return timer(1000);
        },
        { successMessage: 'Yeah it worked!' }
    );
    public blockingCommand = LegacyCommand.create(
        () => {
            return timer(4000);
        },
        { blocking: true }
    );
    public msgCommand = LegacyCommand.create(
        () => {
            return timer(6000);
        },
        {
            progressMessage: 'Please wait...',
        }
    );
    public blockingMsgCommand = LegacyCommand.create(
        () => {
            return timer(6000);
        },
        {
            blocking: true,
            progressMessage: 'Please wait...',
            successMessage: 'The long blocking operation is finally finished!',
        }
    );
    public errorCommand = LegacyCommand.create(() => {
        throw new Error('I threw immedeately! ' + Math.random());
    });
    public saveCommand = LegacyCommand.create(() => {
        return timer(6000);
    });
    public deleteCommand = LegacyCommand.create(() => {
        return timer(6000);
    });
    public errorAsyncCommand = LegacyCommand.create(() => {
        return timer(1000).pipe(
            map((_) => {
                throw new Error('Here is your error!');
            })
        );
    });

    constructor() {
        const appComponent = this.appComponent;

        appComponent.overrideStatusHub = true;
    }

    public ngOnDestroy(): void {
        this.appComponent.overrideStatusHub = false;
    }

    public genError(): void {
        this.statusService
            .registerQuery(
                new Observable((s) => {
                    setTimeout(() => s.error(new Error('Test error 1')), 100);
                })
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public genSuccess(): void {
        this.statusService
            .registerAction(
                new Observable((s) => {
                    setTimeout(() => s.complete(), 3000);
                }),
                'YES IT WORKED'
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerQuery(): void {
        this.statusService
            .registerQuery(timer(15000), {
                statusCategory: this.statusCategory,
            })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public toggleBusy(): void {
        this.busyS.next(!this.busyS.value);
        if (this.busyS.value) {
            this.statusService
                .registerQuery(this.busyS.asObservable().pipe(takeWhile((b) => b)))
                .pipe(takeUntilDestroyed(this._destroyRef))
                .subscribe();
        }
    }

    public toggleBusyWithMessage(): void {
        this.busyS.next(!this.busyS.value);
        if (this.busyS.value) {
            this.statusService
                .registerQuery(this.busyS.asObservable().pipe(takeWhile((b) => b)), {
                    progressMessage: 'Loading something...',
                })
                .pipe(takeUntilDestroyed(this._destroyRef))
                .subscribe();
        }
    }

    public toggleBusyBlocking(): void {
        this.statusService
            .registerQuery(timer(15000), {
                blocking: true,
                progressMessage: merge(
                    timer(6000).pipe(map(() => 'Please wait...')),
                    timer(9000).pipe(map(() => 'Just a little bit...')),
                    timer(12000).pipe(map(() => 'Really, we are almost almost properly there now! Probably...'))
                ),
            })
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }
}
