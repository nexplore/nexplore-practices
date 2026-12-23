import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import {
    AfterViewInit,
    ChangeDetectorRef,
    Directive,
    inject,
    Input,
    OnDestroy,
    OnInit,
    Optional,
    Self,
    SimpleChange,
    SimpleChanges,
} from '@angular/core';
import { SIGNAL, SignalNode, signalSetFn } from '@angular/core/primitives/signals';
import { DestroyService, StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { NgSelectComponent } from '@ng-select/ng-select';
import { outputToObservable } from '@angular/core/rxjs-interop';
import {
    BehaviorSubject,
    combineLatest,
    distinctUntilChanged,
    filter,
    map,
    merge,
    startWith,
    Subject,
    switchMap,
    takeUntil,
} from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { SelectViewSource } from './select-view-source';
import { PuibeSelectDirective } from './select.directive';

/** A property of the ng-select component: a plain value, a signal or a writable (model/input) signal. */
type NgSelectComponentProp = { set?: unknown; [SIGNAL]?: SignalNode<unknown> } | null | undefined;

@Directive({
    standalone: true,
    selector: 'ng-select[puibeSelectViewSource]',
    providers: [DestroyService],
})
export class PuibeSelectViewSourceDirective implements OnInit, OnDestroy, AfterViewInit {
    private _selectViewSourceSubject = new BehaviorSubject<SelectViewSource<Record<string, unknown>>>(null);
    private _selectViewSource$ = this._selectViewSourceSubject.pipe(filter((s) => s != null));
    private _busy$ = this._selectViewSource$.pipe(switchMap((viewSource) => viewSource.busy$));
    private _data$ = this._selectViewSource$.pipe(switchMap((viewSource) => viewSource.pageData$));

    private _searchInputSubject = new Subject<string>();
    /** The search term the view source was filtered with last. */
    private _searchedTerm: string | null = null;

    // The same readonly source as PuibeFormFieldComponent, which renders the readonly value
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    @Input('puibeSelectViewSource')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set selectViewSource(value: SelectViewSource<any>) {
        this._selectViewSourceSubject.next(this._statusService.registerListViewSource(value, this.statusOptions));
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public get selectViewSource(): SelectViewSource<any> {
        return this._selectViewSourceSubject.value;
    }

    /**
     * Options for the status service, specifiying how `selectViewSource` is registered.
     *
     * By default, the status service will register the select view source with the `silent` option set to true, so it will not show a global loading message.
     */
    @Input()
    public statusOptions: StatusProgressOptions = { silent: true };

    @Input()
    public set bindLabel(value: string) {
        if (this.selectViewSource != null) {
            this.selectViewSource.label = value;
        }
    }

    @Input()
    public set bindValue(value: string) {
        if (this.selectViewSource != null) {
            this.selectViewSource.value = value;
        }
    }

    @Input()
    public set searchable(value: boolean) {
        if (this.selectViewSource != null) {
            this.selectViewSource.searchable = value;
            this.setSearchMode(this.selectViewSource.searchable, this.selectViewSource.localSearch);
        }
    }

    constructor(
        @Self() private _ngSelectComponent: NgSelectComponent,
        @Self() @Optional() private _selectDirective: PuibeSelectDirective,
        private _formFieldService: FormFieldService,
        private _changeDetectorRef: ChangeDetectorRef,
        private _destroy$: DestroyService,
        private _statusService: StatusService
    ) {
        // This is a dangerous hack because it relies on the internals of ng-select. Prevents ng-select from trying to override items from ng-options
        (this._ngSelectComponent as unknown as Record<string, unknown>)['_itemsAreUsed'] = true;

        this._writeComponentProp('items', []);
    }

    public ngOnInit() {
        this._selectViewSource$.pipe(takeUntil(this._destroy$)).subscribe((viewSource) => {
            // bindLabel
            if (viewSource.label != null && typeof viewSource.label === 'string') {
                this._writeComponentProp('bindLabel', viewSource.label);
            } else {
                const current = this._readComponentProp<string | undefined>('bindLabel');
                viewSource.label = current ?? viewSource.label;
            }

            // bindValue
            if (viewSource.value != null && typeof viewSource.value === 'string') {
                this._writeComponentProp('bindValue', viewSource.value);
            } else {
                const current = this._readComponentProp<string | undefined>('bindValue');
                viewSource.value = current ?? viewSource.value;
            }

            // searchable
            if (viewSource.searchable != null) {
                this._writeComponentProp('searchable', viewSource.searchable);
            } else {
                const current = this._readComponentProp<boolean | undefined>('searchable');
                viewSource.searchable = current ?? viewSource.searchable;
            }

            this.setSearchMode(viewSource.searchable, viewSource.localSearch);
        });

        this._busy$.pipe(takeUntil(this._destroy$)).subscribe((busy) => {
            this._writeComponentProp('loading', busy);
            const isOpen = this._readComponentProp<boolean>('isOpen');
            if (isOpen) {
                this._formFieldService.setLoading(busy);
            } else {
                this._formFieldService.setLoading(false);
            }
        });

        this._data$.pipe(takeUntil(this._destroy$)).subscribe((data) => {
            this._writeComponentProp('items', data);

            // This is a dangerous hack because it relies on the internals of ng-select.
            // Since ng-select 24, changes of `items` are applied by an effect, which runs with the next change detection of
            // the ng-select. While the ng-select is not rendered (readonly mode), that never happens, so the selected value
            // is not mapped to the new items and the readonly value stays empty. Only the first change is applied
            // synchronously in `ngOnChanges`, so in readonly mode every change is marked as first change.
            const isReadonly = this._readonlyDirective?.isReadonlySignal() === true;
            this._applyItemsToNgSelect(data, isReadonly);
        });

        // The items may have been set before the field became readonly. Apply them again, so the readonly value is mapped.
        this._readonlyDirective?.isReadonly$
            .pipe(
                distinctUntilChanged(),
                filter((isReadonly) => isReadonly),
                takeUntil(this._destroy$)
            )
            .subscribe(() => {
                const items = this._readComponentProp<unknown[] | null | undefined>('items');
                if (items) {
                    this._applyItemsToNgSelect(items, true);
                }
            });

        combineLatest([this._searchInputSubject, this._selectViewSource$])
            .pipe(
                filter(([_, viewSource]) => viewSource.searchable && !viewSource.localSearch),
                takeUntil(this._destroy$)
            )
            .subscribe(([searchInput, viewSource]) => {
                this._searchedTerm = searchInput;
                viewSource.filter({
                    [this._readComponentProp<string | undefined>('bindLabel') ?? viewSource.label ?? 'label']:
                        searchInput,
                });
            });

        // ng-select drops the search term when it closes, and when an item is added (`clearSearchOnAdd`), without
        // passing the empty term to `typeahead`. The view source would keep the filter of the dropped term, so the list
        // stays filtered when it is opened again.
        merge(
            outputToObservable(this._ngSelectComponent.closeEvent),
            outputToObservable(this._ngSelectComponent.addEvent)
        )
            .pipe(takeUntil(this._destroy$))
            .subscribe(() => this._resetSearchIfDropped());
    }

    public ngAfterViewInit(): void {
        if (this._selectDirective) {
            // Override readonly value function to provide a stream of updated data
            this._formFieldService.setReadonlyValueFunction(() =>
                this._data$.pipe(
                    map(() => this._selectDirective.getReadOnlyValue()),
                    startWith(this._selectDirective.getReadOnlyValue())
                )
            );
        }
    }

    public ngOnDestroy() {
        this._selectViewSourceSubject.complete();
        this._searchInputSubject.complete();
    }

    // Applies the items to the ng-select synchronously (relies on the internals of ng-select, see the subscription of `_data$`)
    private _applyItemsToNgSelect(items: unknown, firstChange: boolean) {
        // Only the values ng-select reads, not a full SimpleChange
        const changes: Record<string, Partial<SimpleChange>> = { items: { currentValue: items, firstChange } };
        this._ngSelectComponent.ngOnChanges(changes as SimpleChanges);
        this._changeDetectorRef.markForCheck();
    }

    // Helper to read a property from the ng-select component that may be a plain value or a signal/function
    private _readComponentProp<T = unknown>(prop: string): T {
        const p = (this._ngSelectComponent as unknown as Record<string, unknown>)[prop];
        if (typeof p === 'function') {
            return p();
        }

        return p as T;
    }

    // Helper to write a property to the ng-select component that may accept direct assignment or a signal `.set()` method
    private _writeComponentProp(prop: string, value: unknown): void {
        const component = this._ngSelectComponent as unknown as Record<string, unknown>;
        const p = component[prop] as NgSelectComponentProp;
        if (p != null && typeof p.set === 'function') {
            p.set(value);
            return;
        }

        // This is a dangerous hack relying on Angular signals internals and is only a temporary solution until ng-select supports writable signals
        if (typeof p === 'function' && p[SIGNAL] != null) {
            signalSetFn(p[SIGNAL], value);
            return;
        }

        component[prop] = value;
    }

    /** Filters with an empty term again, when ng-select dropped the term the view source is filtered with. */
    private _resetSearchIfDropped() {
        const searchTerm = this._readComponentProp<string | null>('searchTerm');
        if (this._searchedTerm && !searchTerm) {
            this._searchInputSubject.next('');
        }
    }

    private setSearchMode(searchable: boolean, localSearch: boolean) {
        const currentTypeahead = this._readComponentProp<unknown>('typeahead');
        if (searchable && !localSearch && !currentTypeahead) {
            this._writeComponentProp('typeahead', this._searchInputSubject);
        } else if (currentTypeahead === this._searchInputSubject) {
            this._writeComponentProp('typeahead', null);
        }
    }
}
