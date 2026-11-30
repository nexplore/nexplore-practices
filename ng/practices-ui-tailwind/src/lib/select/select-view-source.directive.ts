import {
    AfterViewInit,
    ChangeDetectorRef,
    Directive,
    effect,
    inject,
    OnDestroy,
    OnInit,
    input,
    untracked,
} from '@angular/core';
import { DestroyService, StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { NgSelectComponent } from '@ng-select/ng-select';
import { BehaviorSubject, combineLatest, filter, map, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { readNgSelectProp, writeNgSelectProp } from './ng-select-props';
import { SelectViewSource } from './select-view-source';
import { PuiSelectDirective } from './select.directive';

@Directive({
    standalone: true,
    selector: 'ng-select[puiSelectViewSource]',
    providers: [DestroyService],
})
export class PuiSelectViewSourceDirective<T = unknown> implements OnInit, OnDestroy, AfterViewInit {
    private _ngSelectComponent = inject(NgSelectComponent, { self: true });
    private _selectDirective = inject(PuiSelectDirective, { self: true, optional: true });
    private _formFieldService = inject(FormFieldService);
    private _changeDetectorRef = inject(ChangeDetectorRef);
    private _destroy$ = inject(DestroyService);
    private _statusService = inject(StatusService);

    private _selectViewSourceSubject = new BehaviorSubject<SelectViewSource<T> | null>(null);
    private _selectViewSource$ = this._selectViewSourceSubject.pipe(filter((s): s is SelectViewSource<T> => s != null));
    private _busy$ = this._selectViewSource$.pipe(switchMap((viewSource) => viewSource.busy$));
    private _data$ = this._selectViewSource$.pipe(switchMap((viewSource) => viewSource.pageData$));

    private _searchInputSubject = new Subject<string>();

    readonly selectViewSource = input<SelectViewSource<T>>(undefined, { alias: 'puiSelectViewSource' });

    /**
     * Options for the status service, specifiying how `selectViewSource` is registered.
     *
     * By default, the status service will register the select view source with the `silent` option set to true, so it will not show a global loading message.
     */
    readonly statusOptions = input<StatusProgressOptions>({ silent: true });

    readonly bindLabel = input<string>();

    readonly bindValue = input<string>();

    readonly searchable = input<boolean>();

    /** The last input values that were applied, so each change is only applied once (in `ngOnInit` or by the effect). */
    private readonly _applied: {
        selectViewSource?: SelectViewSource<T>;
        bindLabel?: string;
        bindValue?: string;
        searchable?: boolean;
    } = {};

    constructor() {
        // This is a dangerous hack because it relies on the internals of ng-select. Prevents ng-select from trying to override items from ng-options
        (this._ngSelectComponent as any)['_itemsAreUsed'] = true;
        writeNgSelectProp(this._ngSelectComponent, 'items', []);

        effect(() => {
            const inputs = {
                selectViewSource: this.selectViewSource(),
                bindLabel: this.bindLabel(),
                bindValue: this.bindValue(),
                searchable: this.searchable(),
            };
            untracked(() => this._applyInputs(inputs));
        });
    }

    ngOnInit() {
        // Apply the bound inputs before subscribing, as the former setter inputs did; the effect applies later changes.
        this._applyInputs({
            selectViewSource: this.selectViewSource(),
            bindLabel: this.bindLabel(),
            bindValue: this.bindValue(),
            searchable: this.searchable(),
        });

        const _subSelectViewSource$ = this._selectViewSource$
            .pipe(takeUntil(this._destroy$))
            .subscribe((viewSource) => {
                if ((viewSource as any).label != null && typeof (viewSource as any).label === 'string') {
                    writeNgSelectProp(this._ngSelectComponent, 'bindLabel', (viewSource as any).label);
                } else {
                    (viewSource as any).label = readNgSelectProp(this._ngSelectComponent, 'bindLabel');
                }

                if ((viewSource as any).value != null && typeof (viewSource as any).value === 'string') {
                    writeNgSelectProp(this._ngSelectComponent, 'bindValue', (viewSource as any).value);
                } else {
                    (viewSource as any).value = readNgSelectProp(this._ngSelectComponent, 'bindValue');
                }

                if (viewSource.searchable != null) {
                    writeNgSelectProp(this._ngSelectComponent, 'searchable', viewSource.searchable);
                } else {
                    viewSource.searchable = readNgSelectProp(this._ngSelectComponent, 'searchable');
                }

                this.setSearchMode(viewSource.searchable, viewSource.localSearch);
            });

        const _subBusy$ = this._busy$.pipe(takeUntil(this._destroy$)).subscribe((busy) => {
            writeNgSelectProp(this._ngSelectComponent, 'loading', busy);
            if (readNgSelectProp(this._ngSelectComponent, 'isOpen')) {
                this._formFieldService.setLoading(busy);
            } else {
                this._formFieldService.setLoading(false);
            }
        });

        const _subData$ = this._data$.pipe(takeUntil(this._destroy$)).subscribe((data) => {
            writeNgSelectProp(this._ngSelectComponent, 'items', data);

            // This is a dangerous hack because it relies on the internals of ng-select
            // It is necessary because angular does not call ngOnChanges when we set properties manually and ng-select uses this to detect changes of items.
            this._ngSelectComponent.ngOnChanges({ items: { currentValue: data } } as any);
            this._changeDetectorRef.markForCheck();
        });

        const _subSearch$ = combineLatest([this._searchInputSubject, this._selectViewSource$])
            .pipe(
                filter(([_, viewSource]) => !!viewSource.searchable && !viewSource.localSearch),
                takeUntil(this._destroy$),
            )
            .subscribe(([searchInput, viewSource]) => {
                const labelKey =
                    readNgSelectProp<string | undefined>(this._ngSelectComponent, 'bindLabel') ??
                    (viewSource as any).label ??
                    'label';
                (viewSource as any).filter({ [labelKey]: searchInput });
            });
    }

    ngAfterViewInit(): void {
        const selectDirective = this._selectDirective;
        if (selectDirective) {
            // Override readonly value function to provide a stream of updated data
            this._formFieldService.setReadonlyValueFunction(() =>
                this._data$.pipe(
                    map(() => selectDirective.getReadOnlyValue()),
                    startWith(selectDirective.getReadOnlyValue()),
                ),
            );
        }
    }

    ngOnDestroy() {
        this._selectViewSourceSubject.complete();
        this._searchInputSubject.complete();
    }

    private _applyInputs(inputs: typeof this._applied) {
        const applied = this._applied;

        if (inputs.selectViewSource !== undefined && inputs.selectViewSource !== applied.selectViewSource) {
            applied.selectViewSource = inputs.selectViewSource;
            this._selectViewSourceSubject.next(
                this._statusService.registerListViewSource(inputs.selectViewSource, this.statusOptions()),
            );
        }

        const viewSource = this._selectViewSourceSubject.value;

        if (inputs.bindLabel !== undefined && inputs.bindLabel !== applied.bindLabel) {
            applied.bindLabel = inputs.bindLabel;
            if (viewSource != null) {
                (viewSource as any).label = inputs.bindLabel;
            }
        }

        if (inputs.bindValue !== undefined && inputs.bindValue !== applied.bindValue) {
            applied.bindValue = inputs.bindValue;
            if (viewSource != null) {
                (viewSource as any).value = inputs.bindValue;
            }
        }

        if (inputs.searchable !== undefined && inputs.searchable !== applied.searchable) {
            applied.searchable = inputs.searchable;
            if (viewSource != null) {
                viewSource.searchable = inputs.searchable;
                this.setSearchMode(viewSource.searchable, viewSource.localSearch);
            }
        }
    }

    private setSearchMode(searchable: boolean | undefined, localSearch: boolean | undefined) {
        const currentTypeahead = readNgSelectProp(this._ngSelectComponent, 'typeahead');
        if (searchable && !localSearch && !currentTypeahead) {
            writeNgSelectProp(this._ngSelectComponent, 'typeahead', this._searchInputSubject);
        } else if (currentTypeahead === this._searchInputSubject) {
            writeNgSelectProp(this._ngSelectComponent, 'typeahead', null);
        }
    }
}
