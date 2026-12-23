import { Directive, EventEmitter, Input, OnDestroy, Output } from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { BehaviorSubject, distinctUntilChanged, map, skip, takeUntil } from 'rxjs';
import { PuibeSelectionMode } from './types';

@Directive({
    selector: '[puibeSelectionMode], puibe-table[selectionMode], puibe-table[selectedItem], puibe-table[selectedItems]',
    standalone: true,
})
export class PuibeSelectionDirective implements OnDestroy {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred type of the public selectedItem(s) getters and observables, see #161
    private _selectionSubject = new BehaviorSubject<any[]>([]);
    private _selectionModeSubject = new BehaviorSubject<PuibeSelectionMode>('single');

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set selectedItem(val: any) {
        this._selectionSubject.next(val instanceof Array ? val : [val]);
    }

    public get selectedItem() {
        return this._selectionSubject.value[0];
    }

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set selectedItems(val: any[]) {
        this._selectionSubject.next(val instanceof Array ? val : val == null ? [] : [val]);
    }

    public get selectedItems() {
        return this._selectionSubject.value;
    }

    public readonly selectedItem$ = this._selectionSubject.pipe(map((s) => s[0]));

    public readonly selectedItems$ = this._selectionSubject.asObservable();

    @Output()
    public readonly selectedItemChange = this.selectedItem$.pipe(skip(1));

    @Output()
    public readonly selectedItemsChange = this.selectedItems$.pipe(skip(1));

    @Input()
    public set puibeSelectionMode(val: PuibeSelectionMode) {
        this.selectionMode = val;
    }

    @Input()
    public set selectionMode(val: PuibeSelectionMode) {
        this._selectionModeSubject.next(val);
    }

    public get selectionMode() {
        return this._selectionModeSubject.value;
    }

    public readonly selectionMode$ = this._selectionModeSubject.asObservable();

    @Output()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: output type, see #161
    public selectionChange = new EventEmitter<any>();

    @Output()
    public puibeSelectionChange = this.selectionChange;

    @Output()
    public selectAll = new EventEmitter<boolean>();

    public toggleAll(selected: boolean) {
        this.selectAll.emit(selected);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: method signature, see #161
    public toggle(item: any, requestSelect?: boolean) {
        switch (this.selectionMode) {
            case 'single': {
                requestSelect = requestSelect == null ? this.selectedItem !== item : requestSelect;
                if (requestSelect) {
                    this.selectedItem = item;
                } else {
                    this.selectedItem = null;
                }
                break;
            }
            case 'multi': {
                let selection = this._selectionSubject.value;
                const existingIndex = selection.indexOf(item);
                if (existingIndex !== -1) {
                    if (requestSelect === false) {
                        const newSelection = [...selection];
                        newSelection.splice(existingIndex, 1);
                        selection = newSelection;
                    }
                } else if (requestSelect !== false) {
                    selection = [...selection, item];
                }

                this.selectedItems = selection;
                break;
            }
        }
    }

    public ngOnDestroy(): void {
        this._selectionSubject.complete();
        this._selectionModeSubject.complete();
    }
}

@Directive({
    selector: '[puibeSelectable], puibe-table-row[selectable]',
    standalone: true,
    providers: [DestroyService],
})
export class PuibeSelectableDirective {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred type of the public selectable getter and observables, see #161
    private _selectableSubject = new BehaviorSubject<boolean | any>(false);
    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set puibeSelectable(val: boolean | any) {
        this._selectableSubject.next(val);
    }

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set selectable(val: boolean | any) {
        this._selectableSubject.next(val);
    }

    public get selectable() {
        return this._selectableSubject.value;
    }

    public readonly selectable$ = this._selectableSubject.pipe(takeUntil(this._destroy$));

    // Fallback used when no model is assigned to the `selectable` binding
    private _fallbackModel = {};

    public readonly selected$ = this._selection.selectedItems$.pipe(
        map((items) => this.selectable && items.includes(this.selectableModel)),
        distinctUntilChanged(),
        takeUntil(this._destroy$)
    );

    public readonly selectionMode$ = this._selection.selectionMode$.pipe(takeUntil(this._destroy$));

    public get selectionMode() {
        return this._selection.selectionMode;
    }

    constructor(
        private _selection: PuibeSelectionDirective,
        private _destroy$: DestroyService
    ) {
        this._selection.selectAll.pipe(takeUntil(this._destroy$)).subscribe((selectAll) => {
            this.toggle(selectAll);
        });
    }

    public toggle(select?: boolean) {
        this._selection.toggle(this.selectableModel, select);
    }

    public get selectableModel() {
        return this.selectable === true ? this._fallbackModel : this.selectable;
    }
}
