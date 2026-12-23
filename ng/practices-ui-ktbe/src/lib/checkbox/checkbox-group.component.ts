import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Input, OnDestroy, Optional } from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, combineLatestWith, map, of, switchMap, takeUntil } from 'rxjs';
import { MarkControlService } from '../form/mark-control.service';
import { PuibeIconInvalidComponent } from '../icons/icon-invalid.component';
import { PuibeIconSpinnerComponent } from '../icons/icon-spinner.component';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the checkbox injects its group, the group registers its checkboxes at runtime.
import { PuibeCheckboxComponent } from './checkbox.component';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-checkbox-group',
    templateUrl: './checkbox-group.component.html',
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `inline-block`).
    styles: '@layer components { :host { display: inline-block; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, PuibeIconInvalidComponent, AsyncPipe, TranslatePipe, PuibeIconSpinnerComponent],
    providers: [DestroyService],
})
export class PuibeCheckboxGroupComponent implements OnDestroy {
    @Input()
    public readonlyEmptyValuePlaceholder: string;

    private readonly _hideOptionalSubject = new BehaviorSubject<boolean>(false);
    private readonly _checkboxesSubject = new BehaviorSubject<PuibeCheckboxComponent[]>([]);
    private readonly _checkboxes$ = this._checkboxesSubject.asObservable();

    public readonly id = 'puibe-checkbox-group-' + nextUniqueId++;

    private readonly _allCheckboxesOptional$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.isRequired$),
                (...values) => values.every((v) => v === false)
            )
        )
    );

    public readonly selectedCheckboxes$ = this._checkboxes$.pipe(
        map((checkboxes) => Array.from(checkboxes)), // unwrap checkboxes from queryList
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.checked$), // resolve the checked$ obs
                (...values) =>
                    values
                        .map((value, index) => {
                            return { label: checkboxes[index].label, checked: value }; // map checked value to checkbox label
                        })
                        .filter((value) => value.checked === true) // only checked checkboxes
            )
        )
    );

    // TODO: Rethink naming of all these observables. They are confusing in the sense that they are not affecting the underlying
    //       form-controls, but rather the visual representation of the control. E.g. `isOptional$` should be `displayAsOptional$`
    //       At the same time, the `invalid$` observable maybe deleted, since it is not used anywhere.
    public readonly isOptional$ = this._allCheckboxesOptional$.pipe(
        combineLatestWith(this._hideOptionalSubject),
        map(([allCheckboxesOptional, hideOptional]) => allCheckboxesOptional && !hideOptional)
    );

    public readonly invalid$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.invalid$),
                (...values) => values.some((v) => v === true)
            )
        )
    );

    public readonly displayAsInvalid$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.displayAsInvalid$),
                (...values) => values.some((v) => v === true)
            )
        )
    );

    public readonly pending$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.pending$),
                (...values) => values.some((v) => v === true)
            )
        )
    );

    public readonly errors$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.errors$),
                (...errorArrays) =>
                    []
                        .concat(...errorArrays)
                        .filter((value, index, array) => array.findIndex((v2) => v2.key === value.key) === index)
            )
        )
    );

    public readonly isReadonly$ = this._readonlyDirective?.isReadonly$ ?? of(false);

    public readonly dirty$ = this._checkboxes$.pipe(
        switchMap((checkboxes) =>
            combineLatest(
                checkboxes.map((c) => c.dirty$),
                (...dirtyStates) => dirtyStates.some((dirty) => dirty)
            )
        )
    );

    @Input()
    public legend: string;

    @Input()
    public isLegendSrOnly = false;

    @Input()
    public legendAsLabel = false;

    @Input()
    public hint: string;

    @Input()
    public displayInline = false;

    @Input()
    public gapVariant: 'default' | 'large' = 'default';

    @Input()
    public hideGroupBorder = false;

    @Input()
    public set hideOptional(value: boolean) {
        this._hideOptionalSubject.next(value);
    }
    constructor(
        private readonly _destroy$: DestroyService,
        private readonly _elementRef: ElementRef<HTMLElement>,
        @Optional() private readonly _markControlService: MarkControlService,
        @Optional() private readonly _readonlyDirective: PuiReadonlyDirective
    ) {
        this._markControlService?.touched$.pipe(takeUntil(this._destroy$)).subscribe(() => {
            this.markAsTouched();
        });
    }

    public ngOnDestroy() {
        this._checkboxesSubject.complete();
    }

    public markAsTouched() {
        this._checkboxesSubject.getValue().forEach((c) => c.markAsTouched());
    }

    /**
     * Registers a child checkbox to the group.
     *
     * This is used to keep track of all checkboxes in the group.
     * Note: the order is not guaranteed.
     *
     * @param checkbox The child checkbox to register.
     * @param _destroy$ A reference to the cihld checkbox's destroy$ observable.
     */
    public registerChildCheckbox(checkbox: PuibeCheckboxComponent, _destroy$: DestroyService) {
        this._checkboxesSubject.next([...this._checkboxesSubject.value, checkbox]);
        _destroy$.pipe(takeUntil(this._destroy$)).subscribe(() => {
            this._checkboxesSubject.next(this._checkboxesSubject.value.filter((c) => c !== checkbox));
        });
    }
}
