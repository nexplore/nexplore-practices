import { A11yModule } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    ElementRef,
    forwardRef,
    HostListener,
    inject,
    linkedSignal,
    OnInit,
    signal,
    TemplateRef,
    input,
    output,
    untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DestroyService, getSignalsFirstValue } from '@nexplore/practices-ui';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { max } from 'date-fns/max';
import { min } from 'date-fns/min';
import { PuiIconArrowComponent } from '../../icons/icon-arrow.component';

import { PuiIconDatepickerTodayComponent } from '../../icons/icon-datepicker-today.component';
import { setHostAttr } from '../../util/utils';
import { PuiCalendarKeyboardNavigationService } from '../services/calendar-keyboard-navigation.service';
import {
    CalendarPeriod,
    CalendarPeriodItem,
    CalendarPeriodType,
    DateInput,
    PuiCalendarPeriodService,
} from '../services/calendar-period.service';
import { PuiCalendarToolbarItemDirective } from './presentation/calendar-toolbar-item.directive';
import { PuiCalendarDateViewComponent } from './views/calendar-date-view.component';
import { PuiCalendarMonthViewComponent } from './views/calendar-month-view.component';
import { PuiCalendarYearViewComponent } from './views/calendar-year-view.component';

let nextUniqueId = 0;

export type CalendarViewMode = CalendarPeriodType;
export type AllowedViewModesArray = ['date', 'month', 'year'] | ['month', 'year'] | ['year'];
const defaultViewModes: AllowedViewModesArray = ['date', 'month', 'year'];
@Component({
    selector: 'pui-calendar',
    templateUrl: './calendar.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiCalendarDateViewComponent,
        PuiCalendarMonthViewComponent,
        PuiCalendarYearViewComponent,
        PuiCalendarToolbarItemDirective,
        NgTemplateOutlet,
        TranslateModule,
        PuiIconArrowComponent,
        PuiIconDatepickerTodayComponent,
        A11yModule,
    ],
    providers: [
        DestroyService,
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => PuiCalendarComponent),
            multi: true,
        },
    ],
    host: {
        '[class]': 'className',
        // Note: Role 'application' allows the keyboard shortcuts to work consistently. Role 'dialog' does not allow this.
        '[attr.role]': 'ariaRole',
        '[class.opacity-70]': 'disabledSignal()',
        '[class.pointer-events-none]': 'disabledSignal()',
        '[attr.aria-disabled]': 'disabledSignal()',
    },
})
export class PuiCalendarComponent implements OnInit, ControlValueAccessor {
    @HostListener('keydown', ['$event'])
    onFocusedKeydown(ev: KeyboardEvent) {
        if (this.disabledSignal()) {
            return;
        }

        this._handleKeydown(ev);
    }

    @HostListener('focusout', ['$event'])
    onFocusout(ev: FocusEvent) {
        if (!ev.relatedTarget && this.focusedDateSignal() && this.isEventTargetOnCalendarOrCurrentDate(ev.target)) {
            ev.preventDefault();

            // This is a accessibility workaround, so that the screen reader does not read the whole description again when navigating between months.
            this._elementRef.nativeElement.querySelector<HTMLElement>('[data-current-month]')?.focus();
        }
    }

    @HostListener('focus', ['$event'])
    onFocusin(ev: FocusEvent) {
        const newInitialDate = this.selectedDateSignal() ?? this.focusedDateSignal();
        if (newInitialDate && !this.isEventTargetOnCalendarOrAnySubchild(ev.relatedTarget)) {
            this._initialDateSignal.set(newInitialDate);
        }
    }

    @HostListener('blur', ['$event'])
    onBlur(ev: FocusEvent) {
        const blurHandler = this.blurHandlerSignal();
        if (!this.isEventTargetOnCalendarOrAnySubchild(ev.relatedTarget) && blurHandler) {
            blurHandler();
        }
    }

    private _calendarKeyboardNavigation = inject(PuiCalendarKeyboardNavigationService);
    private _datePeriodService = inject(PuiCalendarPeriodService);
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _translate = inject(TranslateService);

    /** Handler used by NG_VALUE_ACCESSOR */
    private _changeHandler?: (v: Date | undefined) => void;
    /** Handler used by NG_VALUE_ACCESSOR */
    private _touchedHandler?: () => void;

    /**
     * The initial date is used to determine which date to initially focus when the calendar is opened.
     */
    readonly initialDate = input<DateInput>();

    /** Change view mode between date, month, or year view */
    readonly viewMode = input<CalendarViewMode>();

    readonly hideTodayButton = input(false);

    /**
     * Customize which view modes the user may have access to.
     */
    readonly allowedViewModes = input<AllowedViewModesArray>(defaultViewModes);

    readonly hideWeekLabels = input(false);

    readonly disabled = input(false);

    readonly blurHandler = input<() => void>();

    readonly toolbarAdditionalItemsTemplate = input<TemplateRef<unknown>>();

    readonly id = input<string>();

    readonly selectedDate = input<DateInput>();

    /**
     * The mode of selection, also changes the view mode
     */
    readonly selectionMode = input<CalendarPeriodType>();

    readonly min = input<DateInput>();

    readonly max = input<DateInput>();

    readonly ariaAdditionalDescription = input('');

    // The following signals hold the effective state. They follow the inputs, but can also be set programmatically
    // (e.g. by the calendar picker, which configures the calendar in the flyout), see the `set...` methods below.
    readonly hideTodayButtonSignal = linkedSignal(() => this.hideTodayButton());
    readonly allowedViewModesSignal = linkedSignal<AllowedViewModesArray>(
        () => this.allowedViewModes() || defaultViewModes,
    );
    readonly hideWeekLabelsSignal = linkedSignal(() => this.hideWeekLabels());
    readonly disabledSignal = linkedSignal(() => this.disabled());
    readonly blurHandlerSignal = linkedSignal(() => this.blurHandler());

    private readonly _selectionModeSignal = linkedSignal<CalendarPeriodType>(() => this.selectionMode() ?? 'date');
    private readonly _requestedViewModeSignal = linkedSignal<CalendarViewMode | null>(() => this.viewMode() ?? null);
    private readonly _initialDateSignal = linkedSignal<Date | null>(() => {
        const value = this.initialDate();
        return untracked(() => this._parse(this.activeViewModeSignal(), value));
    });
    private readonly _minDateSignal = linkedSignal<Date | null>(() => {
        const value = this.min();
        return untracked(() => this._parse(this._selectionModeSignal(), value));
    });
    private readonly _maxDateSignal = linkedSignal<Date | null>(() => {
        const value = this.max();
        return untracked(() => this._parse(this._selectionModeSignal(), value));
    });
    private readonly _requestedPeriodSignal = signal<CalendarPeriod | null>(null);
    private readonly _periodSignal = computed(() => {
        // We have to read all dependent signals before using them in any if-branches, so that the tracking works properly!
        const requestedPeriod = this._requestedPeriodSignal();
        const candidate = getSignalsFirstValue(
            this.focusedDateSignal(),
            this.selectedDateSignal(),
            this._initialDateSignal(),
            new Date(),
        ) as Date | null | undefined;
        const fallbackDate = this._restrictDateToMinMax(candidate ?? new Date());

        if (requestedPeriod) {
            return requestedPeriod;
        } else {
            return {
                year: fallbackDate.getFullYear(),
                month: fallbackDate.getMonth(),
            };
        }
    });

    private readonly _prevPeriodSignal = computed(() =>
        this._datePeriodService.movePrevPeriod(this.activeViewModeSignal(), {
            year: this._yearSignal(),
            month: this._monthSignal(),
        }),
    );

    private readonly _nextPeriodSignal = computed(() =>
        this._datePeriodService.moveNextPeriod(this.activeViewModeSignal(), {
            year: this._yearSignal(),
            month: this._monthSignal(),
        }),
    );

    private readonly _monthSignal = computed(() => this._periodSignal()?.month);
    private readonly _yearSignal = computed(() => this._periodSignal()?.year);

    private readonly _initialElementId = this._elementRef.nativeElement.id || 'date-picker';
    readonly idSignal = linkedSignal(() => this.id() ?? this._initialElementId);
    readonly idEffect = effect(() => this._setIdAttr(this.idSignal())); // Syncs the id attribute

    readonly focusedDateSignal = signal<Date | null>(null);
    readonly selectedDateSignal = linkedSignal<Date | undefined>(() => {
        const value = this.selectedDate();
        return untracked(() => this._parse(this._selectionModeSignal(), value) ?? undefined);
    });
    readonly selectedDateEffect = effect(() => {
        const date = this.selectedDateSignal();
        if (date === undefined) {
            return;
        }

        this.selectedDateChange.emit(date);

        if (this._changeHandler) {
            this._changeHandler(date);
        }
    });

    readonly activeViewModeSignal = computed<CalendarViewMode>(() => {
        const vm = getSignalsFirstValue(
            (this._requestedViewModeSignal() ?? undefined) as CalendarViewMode | undefined,
            this._selectionModeSignal(),
            this.allowedViewModesSignal()[0],
        );
        return (vm ?? this.allowedViewModesSignal()[0]) as CalendarViewMode;
    });

    readonly ariaInitialDateLabelSignal = computed(() =>
        this._datePeriodService.formatLong(this.activeViewModeSignal(), this._initialDateSignal()),
    );

    readonly dateForCurrentPeriodViewSignal = computed(() => new Date(this._yearSignal(), this._monthSignal(), 1));

    readonly canMovePrevPeriodSignal = computed(() => {
        const period = this._prevPeriodSignal();

        const prevPeriodDate = new Date(period.year, period.month, 31);
        const minDate = this._minDateSignal();
        if (minDate && prevPeriodDate < minDate) {
            return false;
        }

        return true;
    });

    readonly canMoveNextPeriodSignal = computed(() => {
        const period = this._nextPeriodSignal();

        const nextPeriodDate = new Date(period.year, period.month, 1);
        const maxDate = this._maxDateSignal();
        if (maxDate && nextPeriodDate > maxDate) {
            return false;
        }

        return true;
    });

    readonly isTodayWithinMinMaxSignal = computed(() => {
        const [min, max] = [this._minDateSignal(), this._maxDateSignal()];
        const today = this._getToday();
        if (min && today < min) {
            return false;
        }

        if (max && today > max) {
            return false;
        }

        return true;
    });

    readonly ariaNotificationOutputSignal = signal<string>('');

    /** The help description is for screen reader users, explaing keyboard shortcuts. Changes based on the selection mode.  */
    readonly helpDescriptionSignal = computed(() => {
        switch (this._selectionModeSignal()) {
            case 'month':
                return this._translate.instant('Practices.Labels_DatePicker_HelpDescription_Month');
            case 'year':
                return this._translate.instant('Practices.Labels_DatePicker_HelpDescription_Year');
            case 'date':
            default:
                return this._translate.instant('Practices.Labels_DatePicker_HelpDescription');
        }
    });

    readonly noSelectedDateLabelSignal = computed(() => {
        switch (this._selectionModeSignal()) {
            case 'month':
                return this._translate.instant('Practices.Labels_DatePicker_NoSelectedDate_Month');
            case 'year':
                return this._translate.instant('Practices.Labels_DatePicker_NoSelectedDate_Year');
            case 'date':
            default:
                return this._translate.instant('Practices.Labels_DatePicker_NoSelectedDate');
        }
    });

    readonly focusedDateLabelSignal = computed(
        () =>
            this._translate.instant('Practices.Labels_DatePicker_SelectedDate') +
            ': ' +
            this._datePeriodService.formatLong(this.activeViewModeSignal(), this.focusedDateSignal()),
    );

    readonly labeledByIdSignal = computed(() => this._getLabeledBy(this.idSignal()));
    readonly describedByIdSignal = computed(() => this._getDescribedBy(this.idSignal()));
    readonly valueLabelIdSignal = computed(() => this._getValueLabelBy(this.idSignal()));

    readonly className = 'h-80 w-80 overflow-hidden max-sm:w-screen max-sm:h-96 relative block';

    readonly ariaRole = 'application';

    /**
     * Emits all changes of the selected date
     */
    readonly selectedDateChange = output<Date>();

    /**
     * Emits the date that the user clicked on
     */
    readonly clickDate = output<Date>();

    /**
     * Emits the selected date when the user navigates using the keyboard (ARROW keys or other shortcuts)
     */
    readonly keyboardNavigateDate = output<Date>();

    /**
     * Emits the selected date when ENTER, SPACE or TAB is pressed while datepicker is focused.
     * If ESCAPE is pressed, emits `null`
     */
    readonly keyboardSubmit = output<Date | null>();

    /** Sets the initial date (see `initialDate`) programmatically. */
    setInitialDate(value: DateInput) {
        this._initialDateSignal.set(this._parse(this.activeViewModeSignal(), value));
    }

    /** Sets the view mode (see `viewMode`) programmatically. */
    setViewMode(value: CalendarViewMode) {
        this._requestedViewModeSignal.set(value);
    }

    /** Sets the selection mode (see `selectionMode`) programmatically. */
    setSelectionMode(value: CalendarPeriodType) {
        this._selectionModeSignal.set(value ?? 'date');
    }

    /** Sets the selected date (see `selectedDate`) programmatically. */
    setSelectedDate(value: DateInput | undefined) {
        if (this.selectedDateSignal() !== value) {
            this.selectedDateSignal.set(this._parse(this._selectionModeSignal(), value) ?? undefined);
        }
    }

    /** Sets the min date (see `min`) programmatically. */
    setMin(value: DateInput | undefined) {
        this._minDateSignal.set(this._parse(this._selectionModeSignal(), value));
    }

    /** Sets the max date (see `max`) programmatically. */
    setMax(value: DateInput | undefined) {
        this._maxDateSignal.set(this._parse(this._selectionModeSignal(), value));
    }

    /** Sets the id (see `id`) programmatically. */
    setId(value: string) {
        this.idSignal.set(value);
    }

    /** The parsed min date */
    getMin(): Date | null {
        return this._minDateSignal();
    }

    /** The parsed max date */
    getMax(): Date | null {
        return this._maxDateSignal();
    }
    ngOnInit(): void {
        if (!this._elementRef.nativeElement.hasAttribute('tabIndex')) {
            // Set default tabindex, to make sure it is focusable
            this._elementRef.nativeElement.tabIndex = 0;
        }

        if (!this._elementRef.nativeElement.id) {
            // Set default value for id
            this._setIdAttr('pui-calendar-' + nextUniqueId++);
        }
    }

    // NG_VALUE_ACCESSOR START
    writeValue(obj: Date | null | undefined): void {
        // Normalize undefined to null for external API
        this.setSelectedDate(obj ?? null);
    }
    registerOnChange(fn: (v: Date | undefined) => void): void {
        this._changeHandler = fn;
    }
    registerOnTouched(fn: () => void): void {
        this._touchedHandler = fn;
    }
    setDisabledState?(isDisabled: boolean): void {
        this.disabledSignal.set(isDisabled);
    }
    // NG_VALUE_ACCESSOR END

    focus() {
        this._elementRef.nativeElement.focus();
    }

    getNativeElement() {
        return this._elementRef.nativeElement;
    }

    moveToday() {
        const today = this._getToday();
        if (!this._canMoveToDate(today)) {
            return;
        }

        const newPeriod: CalendarPeriod = { year: today.getFullYear(), month: today.getMonth() };
        if (!this._datePeriodService.arePeriodsEqual(this.activeViewModeSignal(), newPeriod, this._periodSignal())) {
            this._requestedPeriodSignal.set(newPeriod);
        } else {
            this.tryChangePeriodView(this.allowedViewModesSignal()[0]);
        }

        this.focusedDateSignal.set(today);
        this._triggerFocusForCurrentDate();
    }

    private _getToday() {
        return this._datePeriodService.convertDateToFitPeriodType(this._selectionModeSignal(), new Date());
    }

    moveNextPeriod() {
        if (!this.canMoveNextPeriodSignal()) {
            return;
        }

        const nextPeriod = this._nextPeriodSignal();
        this._requestedPeriodSignal.set(nextPeriod);
        this.focusedDateSignal.set(null);
    }

    movePrevPeriod() {
        if (!this.canMovePrevPeriodSignal()) {
            return;
        }

        const prevPeriod = this._prevPeriodSignal();
        this._requestedPeriodSignal.set(prevPeriod);

        this.focusedDateSignal.set(null);
    }

    onItemClick(item: CalendarPeriodItem) {
        if (!this._canMoveToDate(item.date)) {
            return;
        }

        if (this._touchedHandler) {
            this._touchedHandler();
        }

        this._requestedPeriodSignal.set(null);
        if (this.activeViewModeSignal() === this._selectionModeSignal()) {
            this._setDateValue(item.date);
            setTimeout(() => {
                const sel = this.selectedDateSignal();
                if (sel) {
                    this.clickDate.emit(sel);
                }
            });
        } else {
            this._drillDownPeriodView(item.date);
        }
    }

    canChangePeriodView(nextView: CalendarViewMode) {
        const viewModes = this.allowedViewModesSignal() as ReadonlyArray<CalendarViewMode>;
        const currentIndex = viewModes.indexOf(nextView);
        if (currentIndex !== -1) {
            return true;
        } else {
            return false;
        }
    }

    isEventTargetOnCalendarOrCurrentDate(eventTarget: EventTarget | null) {
        if (!eventTarget) {
            return false;
        }
        return (
            eventTarget === this._elementRef.nativeElement ||
            (eventTarget instanceof HTMLElement && eventTarget.matches('[data-focused-date]'))
        );
    }

    isEventTargetOnCalendarOrAnySubchild(eventTarget: EventTarget | null) {
        if (!eventTarget) {
            return false;
        }
        return (
            eventTarget === this._elementRef.nativeElement ||
            (eventTarget instanceof HTMLElement && this._elementRef.nativeElement.contains(eventTarget))
        );
    }

    itemDisabledHandler = (item: CalendarPeriodItem) => {
        return false === this._canMoveToDate(item.date);
    };

    tryChangePeriodView(nextView: CalendarViewMode) {
        if (nextView !== this.activeViewModeSignal() && this.canChangePeriodView(nextView)) {
            this._requestedViewModeSignal.set(nextView);
            const firstItemOfCurrentPeriod = this._datePeriodService.convertDateToFitPeriodType(
                nextView,
                new Date(this._yearSignal(), this._monthSignal()),
            );
            this.focusedDateSignal.set(firstItemOfCurrentPeriod);
            this._triggerFocusForCurrentDate();
        }
    }

    private _drillDownPeriodView(date: Date | null) {
        if (!date) {
            return;
        }
        let nextView: CalendarPeriodType;
        const active = this.activeViewModeSignal();
        const viewModes = this.allowedViewModesSignal() as ReadonlyArray<CalendarViewMode>;
        const currentIndex = viewModes.indexOf(active);
        if (currentIndex === 0) {
            nextView = this.activeViewModeSignal();
        } else if (currentIndex !== -1) {
            nextView = this.allowedViewModesSignal()[currentIndex - 1];
        } else {
            nextView = this.activeViewModeSignal();
        }

        if (nextView !== this.activeViewModeSignal() && this.canChangePeriodView(nextView)) {
            this._requestedViewModeSignal.set(nextView);
            const firstItemOfCurrentPeriod = this._datePeriodService.getFirstItemOfPeriod(this.activeViewModeSignal(), {
                year: date.getFullYear(),
                month: date.getMonth(),
            });
            this.focusedDateSignal.set(firstItemOfCurrentPeriod);
            this._triggerFocusForCurrentDate();
        }
    }

    private _canMoveToDate(date: Date | null | undefined) {
        if (!date) {
            return false;
        }

        const minDate = this._minDateSignal();
        if (
            minDate &&
            this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), date) <
                this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), minDate)
        ) {
            return false;
        }

        const maxDate = this._maxDateSignal();
        if (
            maxDate &&
            this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), date) >
                this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), maxDate)
        ) {
            return false;
        }

        return true;
    }

    private _setDateValue(date: Date | null | undefined) {
        if (date) {
            this.selectedDateSignal.set(date);
        }
    }

    private _handleKeydown(event: KeyboardEvent) {
        if (event.code === 'Enter' && this.isEventTargetOnCalendarOrCurrentDate(event.target)) {
            if (this.activeViewModeSignal() === this._selectionModeSignal()) {
                const f = this.focusedDateSignal();
                if (f) {
                    this._setDateValue(f);
                    const sel = this.selectedDateSignal();
                    if (sel) {
                        this._initialDateSignal.set(sel);
                        this.keyboardSubmit.emit(sel);
                    }
                }
            } else {
                this._drillDownPeriodView(this.focusedDateSignal());
            }

            event.preventDefault();
        } else if (event.code === 'Escape' && this.isEventTargetOnCalendarOrAnySubchild(event.target)) {
            this.keyboardSubmit.emit(null);
        }

        const allowedKeysStartWith = ['Arrow', 'Page', 'Home', 'End'];
        if (allowedKeysStartWith.findIndex((key) => event.code.includes(key)) >= 0) {
            let newDate: Date | null;
            if (
                event.code.startsWith('Arrow') &&
                !document.activeElement?.matches('[data-focused-date]') &&
                !this.selectedDateSignal() &&
                !this.focusedDateSignal()
            ) {
                // There was no focus/selection, so we should focus the initial date
                const startDate = this._getInitialStartDate();
                const isStartDateInsideCurrentPage = this._datePeriodService.dateMatchesPeriod(
                    this.activeViewModeSignal(),
                    startDate,
                    this._periodSignal(),
                );

                newDate = isStartDateInsideCurrentPage ? startDate : this._getFirstDateOfCurrentPeriodPage();
            } else {
                const startDate = this._getInitialStartDate();

                // handle event and get new date
                newDate = this._calendarKeyboardNavigation.navigateDateByKeyboard(
                    this.activeViewModeSignal(),
                    startDate,
                    event,
                );
            }

            if (this._canMoveToDate(newDate)) {
                this.focusedDateSignal.set(newDate);
                this.ariaNotificationOutputSignal.set('');
                this._requestedPeriodSignal.set(null);
                this.keyboardNavigateDate.emit(newDate);
                this._triggerFocusForCurrentDate();
                event.stopPropagation();
                event.preventDefault();
            } else if (newDate) {
                // Notify the (Screenreader)-user that the date could not be navigated to.
                this._notifyScreenreaderOfFailedDateNavigation(newDate);
            }
        }
    }

    private _getInitialStartDate() {
        const startDate = this._datePeriodService.convertDateToFitPeriodType(
            this.activeViewModeSignal(),
            this._restrictDateToMinMax(
                this.focusedDateSignal() ??
                    this.selectedDateSignal() ??
                    this._initialDateSignal() ??
                    this._getFirstDateOfCurrentPeriodPage() ??
                    new Date(),
            ),
        );

        const isStartDateInsideCurrentPage = this._datePeriodService.dateMatchesPeriod(
            this.activeViewModeSignal(),
            startDate,
            this._periodSignal(),
        );

        return isStartDateInsideCurrentPage ? startDate : this._getFirstDateOfCurrentPeriodPage();
    }

    private _getFirstDateOfCurrentPeriodPage() {
        return this._datePeriodService.getFirstItemOfPeriod(this.activeViewModeSignal(), this._periodSignal());
    }

    private _notifyScreenreaderOfFailedDateNavigation(newDate: Date) {
        const prevAriaNotificationOutput = this.ariaNotificationOutputSignal();
        const focused = this.focusedDateSignal();
        if (focused && newDate > focused) {
            this.ariaNotificationOutputSignal.set(
                this._translate.instant('Practices.Labels_DatePicker_Max') +
                    `: ${this._datePeriodService.format(this.activeViewModeSignal(), this._maxDateSignal())}`,
            );
        } else if (focused && newDate < focused) {
            this.ariaNotificationOutputSignal.set(
                this._translate.instant('Practices.Labels_DatePicker_Min') +
                    `: ${this._datePeriodService.format(this.activeViewModeSignal(), this._minDateSignal())}`,
            );
        }

        if (
            prevAriaNotificationOutput === this.ariaNotificationOutputSignal() &&
            this.ariaNotificationOutputSignal()?.length > 1
        ) {
            // Reinforce the message on the second repetition
            this.ariaNotificationOutputSignal.update((text) => text + '! ' + this.focusedDateLabelSignal());
        }
    }
    private _triggerFocusForCurrentDate() {
        // Timeout should trigger after next render, then find element to manually focus
        setTimeout(() => {
            const selectedDateEl =
                this._elementRef.nativeElement.querySelector<HTMLElement>('[data-focused-date="true"]') ??
                this._elementRef.nativeElement.querySelector<HTMLElement>('[data-focused-date="false"]');
            selectedDateEl?.focus();
        });
    }

    private _restrictDateToMinMax(date: Date): Date {
        let newDate = date;
        const maxDate = this._maxDateSignal();
        if (maxDate) {
            newDate = min([
                newDate,
                this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), maxDate),
            ]);
        }

        const minDate = this._minDateSignal();
        if (minDate) {
            newDate = max([
                newDate,
                this._datePeriodService.convertDateToFitPeriodType(this.activeViewModeSignal(), minDate),
            ]);
        }

        return newDate;
    }

    private _parse(type: CalendarPeriodType, value: DateInput | undefined): Date | null {
        return this._datePeriodService.parse(type, value ?? null, { strict: false });
    }

    private _getLabeledBy(baseId: string) {
        return baseId + '-timeperiod';
    }

    private _getValueLabelBy(baseId: string) {
        return baseId + '-value';
    }

    private _getDescribedBy(baseId: string) {
        return baseId + '-desc';
    }

    private _setIdAttr(id: string) {
        setHostAttr('id', id, this._elementRef);
        setHostAttr('aria-labelledby', this._getLabeledBy(id), this._elementRef);
        setHostAttr('aria-describedby', this._getDescribedBy(id), this._elementRef);
    }
}
