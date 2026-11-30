import {
    DestroyRef,
    Directive,
    ElementRef,
    HostListener,
    OnInit,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { DestroyService } from '@nexplore/practices-ui';
import { EMPTY, Observable, filter, switchMap, takeUntil } from 'rxjs';
import { setHostAttr } from '../util/utils';
import { AllowedViewModesArray, CalendarViewMode } from './calendar/calendar.component';
import { PuiCalendarFlyoutRef, PuiCalendarFlyoutService } from './services/calendar-flyout.service';
import { CalendarPeriodType, DateInput, PuiCalendarPeriodService } from './services/calendar-period.service';

@Directive({
    selector: '[puiCalendarPickerAnchor]',
    standalone: true,
    providers: [DestroyService],
})
/** @internal */
export class PuiCalendarPickerAnchorDirective implements OnInit {
    @HostListener('keydown', ['$event'])
    onKeydown(ev: KeyboardEvent) {
        if (ev.code === 'Enter' || ev.code === 'Space') {
            ev.preventDefault();
            if (!this.disableCalendarKeyboardActivation()) {
                this.toggleOverlayAndApplyPreviewDate({ side: 'start', initiator: 'keyboard' });
            } else if (this._flyoutRef) {
                this._applyPreviewDate();
                this.closeOverlay();
            }
        } else if (ev.code === 'Escape') {
            this.closeOverlay();
        }
    }

    @HostListener('blur', ['$event'])
    onBlur(ev: FocusEvent) {
        // If we have an open overlay, close it (unless it is the next focused target)
        if (!!this._flyoutRef && !this._flyoutRef?.calendar.isEventTargetOnCalendarOrAnySubchild(ev.relatedTarget)) {
            this.closeOverlay();
        }
    }

    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _calendarFlyoutService = inject(PuiCalendarFlyoutService);
    private readonly _calendarPeriodService = inject(PuiCalendarPeriodService);
    private readonly _destroy$ = inject(DestroyService);
    private _previewDate: Date | null = null;
    private _date: Date | null = null;
    private _flyoutRef: PuiCalendarFlyoutRef | null = null;
    private _isDestroyed = false;

    static readonly HOST_DIRECTIVE_FOR_INPUT = {
        directive: PuiCalendarPickerAnchorDirective,
        inputs: [
            'type',
            'disableCalendarKeyboardActivation',
            'calendarViewMode',
            'calendarAllowedViewModes',
            'calendarHideWeekLabels',
            'calendarHideTodayButton',
            'calendarInitialDate',
            'disableCalendar',
            'min',
            'max',
        ],
    };

    /**
     * By default, The calendar popup will toggle open and closed when pressing ENTER or SPACE.
     * Set `true` to disable this behavior.
     */
    readonly disableCalendarKeyboardActivation = input(false);

    readonly calendarViewMode = input<CalendarViewMode | undefined>();

    readonly type = input<CalendarPeriodType>('date');

    readonly calendarAllowedViewModes = input<AllowedViewModesArray | undefined>();

    /** Fallback for `calendarAllowedViewModes`, set by the input directives (date, month, year) */
    private readonly _defaultCalendarAllowedViewModes = signal<AllowedViewModesArray | undefined>(undefined);

    /** The allowed view modes of the calendar: the bound `calendarAllowedViewModes`, or the default of the input type. */
    readonly effectiveCalendarAllowedViewModes = computed(
        () => this.calendarAllowedViewModes() || this._defaultCalendarAllowedViewModes(),
    );

    readonly calendarHideWeekLabels = input<boolean | undefined>();

    readonly calendarHideTodayButton = input<boolean | undefined>();

    readonly calendarInitialDate = input<DateInput | undefined>();

    /** Set `true` to completely disable the calendar popup. */
    readonly disableCalendar = input(false);

    readonly min = input<DateInput>();

    readonly max = input<DateInput>();

    /** The parsed `min` date */
    readonly minDate = computed(() =>
        this._calendarPeriodService.parse(this.type(), this.min() ?? null, { strict: true }),
    );

    /** The parsed `max` date */
    readonly maxDate = computed(() =>
        this._calendarPeriodService.parse(this.type(), this.max() ?? null, { strict: true }),
    );

    readonly calendarOpenChange = output<boolean>();

    readonly calendarDateChange = output<Date>();

    /** `calendarOpenChange` as observable */
    readonly calendarOpenChange$ = outputToObservable(this.calendarOpenChange);

    /** `calendarDateChange` as observable */
    readonly calendarDateChange$ = outputToObservable(this.calendarDateChange);

    /** Sets the allowed view modes that are used, if `calendarAllowedViewModes` is not bound. */
    setDefaultCalendarAllowedViewModes(value: AllowedViewModesArray) {
        this._defaultCalendarAllowedViewModes.set(value);
    }

    constructor() {
        inject(DestroyRef).onDestroy(() => (this._isDestroyed = true));
    }

    ngOnInit() {
        const disableCalendar = this.disableCalendar();
        setHostAttr('autocomplete', !disableCalendar && 'off', this._elementRef);
        setHostAttr('aria-haspopup', !disableCalendar && 'dialog', this._elementRef);

        const overlayOpenChange$ = this.calendarOpenChange$.pipe(takeUntil(this._destroy$));

        const _overlayOpenChangeSubscription = overlayOpenChange$
            .pipe(
                switchMap((open) => {
                    const calendar = this._flyoutRef?.calendar;

                    setHostAttr('aria-controls', (open && calendar?.getNativeElement().id) ?? false, this._elementRef);
                    setHostAttr('aria-haspopup', open && 'dialog', this._elementRef);
                    setHostAttr('aria-expanded', open ? 'true' : 'false', this._elementRef);
                    setHostAttr('aria-label', open && '', this._elementRef);

                    if (open) {
                        if (calendar) {
                            calendar.setSelectedDate(this.getDate() ?? undefined);
                            calendar.setId(this._elementRef.nativeElement.id + '-datepicker');
                        }

                        return new Observable(() => {
                            this._previewDate = null;
                            const subscriptions = calendar
                                ? [
                                      calendar.selectedDateChange.subscribe((newDate) => {
                                          this._setNewDate(newDate);
                                      }),
                                      calendar.clickDate.subscribe(() => {
                                          this.closeOverlay();
                                          this._elementRef.nativeElement.focus();
                                      }),
                                      calendar.keyboardNavigateDate.subscribe((date) => {
                                          this._previewDate = date;
                                          setHostAttr(
                                              'aria-label',
                                              this._calendarPeriodService.format(this.type(), date),
                                              this._elementRef,
                                          );
                                      }),
                                  ]
                                : [];

                            return () => {
                                subscriptions.forEach((s) => s.unsubscribe());
                            };
                        });
                    } else {
                        return EMPTY;
                    }
                }),
            )
            .subscribe();
    }

    isOpen() {
        return !!this._flyoutRef;
    }

    toggleOverlayAndApplyPreviewDate(options: { side: 'start' | 'end'; initiator: 'button' | 'keyboard' }) {
        if (this._flyoutRef) {
            this._applyPreviewDate();
            this.closeOverlay();
        } else {
            this.openOverlay(options);
        }
    }

    openOverlay({ side, initiator }: { side: 'start' | 'end'; initiator: 'button' | 'keyboard' }) {
        if (this._flyoutRef || this.disableCalendar()) {
            return;
        }

        this._flyoutRef = this._calendarFlyoutService.openCalendarFlyout({
            side,
            anchorRef: this._elementRef,
            configureCalendar: (calendar) => {
                calendar.setSelectedDate(this.getDate() ?? undefined);
                calendar.setMin(this.minDate());
                calendar.setMax(this.maxDate());
                const calendarAllowedViewModes = this.effectiveCalendarAllowedViewModes();
                if (calendarAllowedViewModes) {
                    calendar.allowedViewModesSignal.set(calendarAllowedViewModes);
                }
                const calendarViewMode = this.calendarViewMode();
                if (calendarViewMode) {
                    calendar.setViewMode(calendarViewMode);
                }
                const type = this.type();
                if (type) {
                    calendar.setSelectionMode(type);
                }
                const calendarHideWeekLabels = this.calendarHideWeekLabels();
                if (calendarHideWeekLabels !== undefined) {
                    calendar.hideWeekLabelsSignal.set(calendarHideWeekLabels);
                }
                const calendarHideTodayButton = this.calendarHideTodayButton();
                if (calendarHideTodayButton !== undefined) {
                    calendar.hideTodayButtonSignal.set(calendarHideTodayButton);
                }
                const calendarInitialDate = this.calendarInitialDate();
                if (calendarInitialDate !== undefined) {
                    calendar.setInitialDate(calendarInitialDate);
                }

                const _keyboardSubmitSubscription = outputToObservable(calendar.keyboardSubmit)
                    .pipe(takeUntil(this.calendarOpenChange$.pipe(filter((open) => !open))))
                    .subscribe((date) => {
                        if (date) {
                            this._setNewDate(date);
                        }

                        this.closeOverlay();

                        if (initiator === 'keyboard') {
                            setTimeout(() => {
                                this._elementRef.nativeElement.focus();
                            });
                        }
                    });
            },
            onClose: () => {
                // The flyout may outlive this directive, emitting on a destroyed output would throw
                if (!this._isDestroyed) {
                    this.calendarOpenChange.emit(false);
                }
                this._flyoutRef = null;
            },
        });

        this.calendarOpenChange.emit(true);
    }

    closeOverlay() {
        this._flyoutRef?.close();
    }

    setDate(date: Date | null) {
        this._date = date;
        if (this._flyoutRef?.calendar) {
            this._flyoutRef.calendar.setSelectedDate(date ?? undefined);
        }
    }

    getDate(): Date | null {
        return this._date;
    }

    private _setNewDate(newDate: Date) {
        if (this.getDate() !== newDate) {
            this.setDate(newDate);
            this.calendarDateChange.emit(newDate);
        }
    }

    private _applyPreviewDate() {
        if (this._previewDate && this.getDate() !== this._previewDate) {
            this._setNewDate(this._previewDate);
        }
    }
}
