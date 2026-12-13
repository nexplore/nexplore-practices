import {
    DestroyRef,
    Directive,
    ElementRef,
    OutputRefSubscription,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { AllowedViewModesArray, CalendarViewMode, PuiCalendarComponent } from './calendar/calendar.component';
import { PuiCalendarFlyoutRef, PuiCalendarFlyoutService } from './services/calendar-flyout.service';
import { CalendarPeriodType, DateInput, PuiCalendarPeriodService } from './services/calendar-period.service';

/**
 * Opens the calendar flyout for an input (used as host directive by the date, month and year inputs).
 * @internal
 */
@Directive({
    selector: '[puiCalendarPickerAnchor]',
    host: {
        '[attr.autocomplete]': 'disableCalendar() ? null : "off"',
        '[attr.role]': 'disableCalendar() ? null : "combobox"',
        '[attr.aria-haspopup]': 'disableCalendar() ? null : "dialog"',
        '[attr.aria-expanded]': 'disableCalendar() ? null : isOpen() ? "true" : "false"',
        '[attr.aria-controls]': 'calendarId()',
        '[attr.aria-label]': 'ariaLabel()',
        '(keydown)': 'onKeydown($event)',
        '(blur)': 'onBlur($event)',
    },
})
export class PuiCalendarPickerAnchorDirective {
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _calendarFlyoutService = inject(PuiCalendarFlyoutService);
    private readonly _calendarPeriodService = inject(PuiCalendarPeriodService);

    private readonly _flyoutRef = signal<PuiCalendarFlyoutRef | null>(null);
    private readonly _date = signal<Date | null>(null);
    /** The date the user navigated to with the keyboard, applied when the calendar is closed with ENTER or SPACE. */
    private _previewDate: Date | null = null;
    private _destroyed = false;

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

    /** Whether the calendar flyout is open. */
    readonly isOpen = computed(() => !!this._flyoutRef());

    /** The id of the open calendar. */
    protected readonly calendarId = signal<string | null>(null);

    /** While the calendar is open, the date the user navigated to with the keyboard. */
    protected readonly ariaLabel = signal<string | null>(null);

    readonly calendarOpenChange = output<boolean>();

    readonly calendarDateChange = output<Date>();

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this._destroyed = true;
            this.closeOverlay();
        });
    }

    /** Sets the allowed view modes that are used, if `calendarAllowedViewModes` is not bound. */
    setDefaultCalendarAllowedViewModes(value: AllowedViewModesArray) {
        this._defaultCalendarAllowedViewModes.set(value);
    }

    protected onKeydown(ev: KeyboardEvent) {
        if (ev.code === 'Enter' || ev.code === 'Space') {
            ev.preventDefault();
            if (!this.disableCalendarKeyboardActivation()) {
                this.toggleOverlayAndApplyPreviewDate({ side: 'start', initiator: 'keyboard' });
            } else if (this.isOpen()) {
                this._applyPreviewDate();
                this.closeOverlay();
            }
        } else if (ev.code === 'Escape') {
            this.closeOverlay();
        }
    }

    protected onBlur(ev: FocusEvent) {
        // If we have an open overlay, close it (unless it is the next focused target)
        const flyoutRef = this._flyoutRef();
        if (flyoutRef && !flyoutRef.calendar.isEventTargetOnCalendarOrAnySubchild(ev.relatedTarget)) {
            this.closeOverlay();
        }
    }

    toggleOverlayAndApplyPreviewDate(options: { side: 'start' | 'end'; initiator: 'button' | 'keyboard' }) {
        if (this.isOpen()) {
            this._applyPreviewDate();
            this.closeOverlay();
        } else {
            this.openOverlay(options);
        }
    }

    openOverlay({ side, initiator }: { side: 'start' | 'end'; initiator: 'button' | 'keyboard' }) {
        if (this.isOpen() || this.disableCalendar()) {
            return;
        }

        let subscriptions: OutputRefSubscription[] = [];
        const flyoutRef = this._calendarFlyoutService.openCalendarFlyout({
            side,
            anchorRef: this._elementRef,
            configureCalendar: (calendar) => {
                this._configureCalendar(calendar);
                subscriptions = this._subscribeToCalendar(calendar, initiator);
            },
            onClose: () => {
                subscriptions.forEach((subscription) => subscription.unsubscribe());
                this._flyoutRef.set(null);
                this.calendarId.set(null);
                this.ariaLabel.set(null);
                // The flyout may outlive this directive, emitting on a destroyed output would throw
                if (!this._destroyed) {
                    this.calendarOpenChange.emit(false);
                }
            },
        });

        this._flyoutRef.set(flyoutRef);
        this._previewDate = null;
        this.ariaLabel.set('');
        this.calendarOpenChange.emit(true);
    }

    closeOverlay() {
        this._flyoutRef()?.close();
    }

    setDate(date: Date | null) {
        this._date.set(date);
        this._flyoutRef()?.calendar.setSelectedDate(date ?? undefined);
    }

    getDate(): Date | null {
        return this._date();
    }

    private _configureCalendar(calendar: PuiCalendarComponent) {
        const calendarId = this._elementRef.nativeElement.id + '-datepicker';
        calendar.setId(calendarId);
        this.calendarId.set(calendarId);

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
        calendar.setSelectionMode(this.type());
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
    }

    private _subscribeToCalendar(
        calendar: PuiCalendarComponent,
        initiator: 'button' | 'keyboard',
    ): OutputRefSubscription[] {
        return [
            calendar.value.subscribe((date) => date && this._setNewDate(date)),
            calendar.clickDate.subscribe(() => {
                this.closeOverlay();
                this._elementRef.nativeElement.focus();
            }),
            calendar.keyboardNavigateDate.subscribe((date) => {
                this._previewDate = date;
                this.ariaLabel.set(this._calendarPeriodService.format(this.type(), date));
            }),
            calendar.keyboardSubmit.subscribe((date) => {
                if (date) {
                    this._setNewDate(date);
                }

                this.closeOverlay();

                if (initiator === 'keyboard') {
                    setTimeout(() => this._elementRef.nativeElement.focus());
                }
            }),
        ];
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
