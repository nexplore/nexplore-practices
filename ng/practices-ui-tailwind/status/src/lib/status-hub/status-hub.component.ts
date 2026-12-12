import { A11yModule } from '@angular/cdk/a11y';
import { BlockScrollStrategy, ViewportRuler } from '@angular/cdk/overlay';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    DestroyRef,
    effect,
    inject,
    input,
    output,
    Signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
    AggregatedStatusInfo,
    StatusCategory,
    StatusEventExt,
    StatusHubConfig,
    StatusHubService,
} from '@nexplore/practices-ng-status';
import { PuiLabelPipe } from '@nexplore/practices-ui-tailwind';
import { injectLabel } from '@nexplore/practices-ui-tailwind';
import { debounceTime, delay, of, switchMap } from 'rxjs';
import { PuiIconComponent } from '@nexplore/practices-ui-tailwind';
import { IconSize } from '@nexplore/practices-ui-tailwind';
import { PuiStatusToastComponent } from '../status-toast/status-toast.component';
import { PuiToastComponent } from '@nexplore/practices-ui-tailwind';
import { PuiErrorStatusDirective } from './status-error.directive';

type ToastPosition = 'top-left' | 'top' | 'top-right' | 'bottom-left' | 'bottom' | 'bottom-right';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-status-hub',
    templateUrl: './status-hub.component.html',
    imports: [
        PuiStatusToastComponent,
        PuiToastComponent,
        PuiIconComponent,
        NgTemplateOutlet,
        PuiLabelPipe,
        A11yModule,
    ],
    host: { class: 'pui-status-hub' },
})
export class PuiStatusHubComponent {
    protected readonly IconSize = IconSize;

    private readonly _statusHub = inject(StatusHubService);
    private readonly _label = injectLabel();
    private readonly _blockScroll = new BlockScrollStrategy(inject(ViewportRuler), inject(DOCUMENT));

    readonly statusError = contentChild(PuiErrorStatusDirective);

    /**
     * Allows to override the default configuration of the status hub service.
     */
    readonly statusHubConfig = input<Partial<StatusHubConfig> | undefined>(undefined);

    /**
     * Configures the time in milliseconds, that incoming message/error-alerts will be throttled, to prevent flickering and information-overload.
     */
    readonly alertThrottleTimeMs = input(100);

    /**
     * Configures the time in milliseconds, which the busy spinner will wait until shown, preventing flickering and information-overload.
     */
    readonly spinnerThrottleTimeMs = input(2000);

    readonly disableDefaultProgressMessage = input(false);

    readonly position = input<ToastPosition>('bottom-left');

    readonly dismissed = output<StatusEventExt>();

    protected readonly positionClasses = computed(() => getPositionClasses(this.position()));

    // The aggregated status is not available synchronously in every setup, null until the first emission
    private readonly _status = toSignal(this._statusHub.status$, { initialValue: null });

    /** `true` while a blocking operation is running. */
    readonly busyAndBlocking = toSignal(this._statusHub.busyAndBlocking$, { initialValue: false });

    /** The progress message of the running operations, delayed by `spinnerThrottleTimeMs` to prevent flickering. */
    readonly progressMessage = this._delayTruthy(
        computed(() => {
            const status = this._status();
            return status ? this._getProgressMessage(status) : null;
        }),
    );

    /** `true` while busy without a progress message, delayed by `spinnerThrottleTimeMs` to prevent flickering of the spinner. */
    readonly busyNoMessage = this._delayTruthy(computed(() => !this.progressMessage() && !!this._status()?.busy));

    /** The latest status events (success messages and errors) to show as toasts. */
    readonly statusToasts = toSignal(
        toObservable(this.statusHubConfig).pipe(
            switchMap((config) => {
                // Make sure the configuration passed via input is applied before subscribing
                if (config) {
                    this._statusHub.config = { ...this._statusHub.config, ...config };
                }

                return this._statusHub
                    .getLatestStatusEventsWithConfig$(this._statusHub.config)
                    .pipe(debounceTime(this.alertThrottleTimeMs())); // Debounce to prevent extreme fast flickering
            }),
        ),
        { initialValue: [] as StatusEventExt[] },
    );

    constructor() {
        effect(() => {
            if (this.busyAndBlocking()) {
                this._blockScroll.enable();
            } else {
                this._blockScroll.disable();
            }
        });

        inject(DestroyRef).onDestroy(() => this._blockScroll.disable());
    }

    /** Passes falsy values immediately, but truthy values (except the initial one) only after `spinnerThrottleTimeMs`. */
    private _delayTruthy<T>(source: Signal<T>): Signal<T> {
        return toSignal(
            toObservable(source).pipe(
                switchMap((value, i) =>
                    value && i > 0 ? of(value).pipe(delay(this.spinnerThrottleTimeMs())) : of(value),
                ),
            ),
            { initialValue: source() },
        );
    }

    private _getProgressMessage(
        status: Pick<AggregatedStatusInfo, 'statusCategory'> & { progressMessage?: string | null },
    ): string | null {
        if (status.progressMessage) {
            return status.progressMessage;
        }

        if (!this.disableDefaultProgressMessage() && status.statusCategory) {
            const key = getMessageKeyForStatusCategory(status.statusCategory);
            if (key) {
                return this._label(key);
            }
        }

        return null;
    }
}

function getMessageKeyForStatusCategory(statusCategory: StatusCategory): string | null {
    switch (statusCategory) {
        case 'action':
            return 'Practices.Labels_Status_Action';
        case 'action-delete':
            return 'Practices.Labels_Status_Action_Delete';
        case 'action-save':
            return 'Practices.Labels_Status_Action_Save';
        case 'query':
            return 'Practices.Labels_Status_Query';
        case 'query-list':
            return 'Practices.Labels_Status_Query_List';
        default:
            return null;
    }
}

function getPositionClasses(position: ToastPosition): string {
    switch (position) {
        case 'bottom':
            return 'items-center bottom-0 left-0 right-0 md:bottom-5 lg:bottom-10';
        case 'bottom-left':
            return 'items-start bottom-0 left-0 md:bottom-5 md:left-5 lg:bottom-10 lg:left-10';
        case 'bottom-right':
            return 'items-end bottom-0 right-0 md:bottom-5 md:right-5 lg:bottom-10 lg:right-10';
        case 'top':
            return 'items-center top-0 left-0 right-0 md:top-5 lg:top-10';
        case 'top-left':
            return 'items-start top-0 left-0  md:top-5 md:left-5 lg:top-10 lg:left-10';
        case 'top-right':
            return 'items-end top-0 right-0 md:top-5 md:right-5 lg:top-10 lg:right-10';
        default:
            return '';
    }
}
