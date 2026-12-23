import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StatusService } from '@nexplore/practices-ui';
import { interval, of } from 'rxjs';
import { delay, map, take } from 'rxjs/operators';

@Component({
    selector: 'app-status-view',
    templateUrl: './status-view.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
})
export class StatusViewComponent {
    private readonly _destroyRef = inject(DestroyRef);

    private statusService = inject(StatusService);

    public register3SecondQuery() {
        this.statusService
            .registerQuery(of(true).pipe(delay(3000)))
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerClientUnsubscribingQuery() {
        this.statusService
            .registerQuery(interval(1000).pipe(take(2)))
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerQueryWithError() {
        this.statusService
            .registerQuery(
                interval(1000).pipe(
                    map(() => {
                        throw new Error('The query failed');
                    })
                )
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerActionWithDefaultSuccessMessage() {
        this.statusService
            .registerAction(of(true).pipe(delay(1000)))
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerActionWithCustomSuccessMessage() {
        this.statusService
            .registerAction(of(true).pipe(delay(1000)), 'The action completed with a custom message')
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerActionWithDefaultErrorMessage() {
        this.statusService
            .registerAction(
                interval(1000).pipe(
                    map(() => {
                        throw new Error('The action failed');
                    })
                )
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }

    public registerActionWithCustomErrorMessage() {
        this.statusService
            .registerAction(
                interval(1000).pipe(
                    map(() => {
                        throw new Error('The action failed');
                    })
                ),
                undefined,
                'The action failed with a custom message'
            )
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe();
    }
}
