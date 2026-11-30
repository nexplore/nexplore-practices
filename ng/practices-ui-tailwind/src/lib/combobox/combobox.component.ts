import { NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    afterRenderEffect,
    booleanAttribute,
    computed,
    contentChild,
    effect,
    inject,
    input,
    model,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { OverlayModule } from '@angular/cdk/overlay';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { distinctUntilChanged, map, of, skip, switchMap, timer } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { FORM_CONFIG } from '../form/form.config';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';
import { PuiIconCloseComponent } from '../icons/icon-close.component';
import { PuiIconSearchComponent } from '../icons/icon-search.component';
import { SelectViewSource } from '../select/select-view-source';
import { isDefinedAndNotEmptyArray } from '../util/utils';
import { PuiComboboxOptionDirective } from './combobox-option.directive';

const baseArrowIconClassName = 'transition-transform duration-300 ease-in-out flex flex-col justify-center scale-50';
const arrowDownIconClassName = `${baseArrowIconClassName} rotate-0`;
const arrowUpIconClassName = `${baseArrowIconClassName} -rotate-180`;

interface ComboboxGroup<T> {
    label: string | null;
    id: string;
    items: T[];
}

let nextId = 0;

/**
 * A select with search, multiple selection and items loaded from a server, built on Angular Aria
 * (`@angular/aria/combobox` and `@angular/aria/listbox`, WAI-ARIA combobox and listbox patterns).
 *
 * Use it inside a `pui-form-field` like an input:
 *
 * ```html
 * <pui-form-field>
 *     <label puiLabel>Food</label>
 *     <pui-combobox puiInput [items]="foods" bindLabel="name" bindValue="id" formControlName="food" />
 * </pui-form-field>
 *
 * <!-- items, label, value and search from a SelectViewSource -->
 * <pui-combobox puiInput [puiSelectViewSource]="foodSource" [multiple]="true" formControlName="foods" />
 * ```
 *
 * For a plain single selection without search, a native `<select puiInput>` is enough.
 */
@Component({
    standalone: true,
    selector: 'pui-combobox',
    templateUrl: './combobox.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        Combobox,
        ComboboxPopup,
        ComboboxWidget,
        Listbox,
        Option,
        OverlayModule,
        NgTemplateOutlet,
        TranslateModule,
        PuiIconCloseComponent,
    ],
    host: {
        class: 'pui-combobox block',
        '[class.pui-hide-invalid]': '!displayAsInvalid()',
        '(focusout)': 'onFocusout($event)',
    },
})
export class PuiComboboxComponent<T = any> implements ControlValueAccessor, AfterViewInit {
    private readonly _ngControl = inject(NgControl, { self: true, optional: true });
    private readonly _formFieldService = inject(FormFieldService, { optional: true });
    private readonly _translate = inject(TranslateService);
    private readonly _config = inject(FORM_CONFIG, { optional: true });
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /** The items to choose from (ignored if a view source is set). */
    readonly items = input<readonly T[] | null | undefined>();

    /** Loads the items (and searches them on the server unless `localSearch` is set). */
    readonly viewSource = input<SelectViewSource<T> | null | undefined>(undefined, { alias: 'puiSelectViewSource' });

    /** The property of an item that is displayed. Primitive items are displayed as they are. */
    readonly bindLabel = input<string>();

    /** The property of an item that is the value. Without it, the item itself is the value. */
    readonly bindValue = input<string>();

    /** The property of an item by which the options are grouped. */
    readonly groupBy = input<string>();

    /** Allows to select several items; the value is an array. */
    readonly multiple = input(false, { transform: booleanAttribute });

    /** Whether the user can type to search. Defaults to `true`, or to `searchable` of the view source. */
    readonly searchable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /**
     * Whether the items are filtered by the search text in the browser. Set it to `false` if you load the items
     * yourself on `(searchTextChange)`. Ignored with a view source (which decides itself).
     */
    readonly filterLocally = input(true, { transform: booleanAttribute });

    /** Whether the selection can be removed with the clear button of the form field. */
    readonly clearable = input(true, { transform: booleanAttribute });

    /** Shows the loading state (e.g. while you load items on `(searchTextChange)`). */
    readonly loading = input(false, { transform: booleanAttribute });

    readonly placeholder = input<string>();

    readonly id = input<string>();

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    readonly useSearchIconIfSearchable = input<boolean>(this._config?.useSearchIconIfSelectSearchable ?? false);

    /** Whether the options are shown. */
    readonly expanded = model(false);

    /** The search text, debounced. */
    readonly searchTextChange = output<string>();

    protected readonly optionTemplate = contentChild(PuiComboboxOptionDirective<T>);
    protected readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
    protected readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
    private readonly _listbox = viewChild(Listbox);
    private readonly _combobox = viewChild(Combobox);

    protected readonly baseId = `pui-combobox-${nextId++}`;
    protected readonly inputId = signal(this.baseId + '-input');
    protected readonly searchTerm = signal('');
    protected readonly disabled = signal(false);
    protected readonly displayAsInvalid = signal(false);
    protected readonly required = signal(false);
    protected readonly describedBy = signal<string | null>(null);
    protected readonly formFieldPlaceholder = signal<string | null>(null);

    /** The form value: a value (or `null`) or, with `multiple`, an array of values. */
    private readonly _value = signal<unknown>(null);

    /** Items that were selected or resolved before, so their labels stay known when they are not loaded anymore. */
    private readonly _knownItems = signal(new Map<unknown, T>());

    private _onChange: (value: unknown) => void = () => undefined;
    private _onTouched: () => void = () => undefined;

    private readonly _viewSourceData = toSignal(
        toObservable(this.viewSource).pipe(switchMap((source) => (source ? source.pageData$ : of(null)))),
        { initialValue: null },
    );
    private readonly _viewSourceBusy = toSignal(
        toObservable(this.viewSource).pipe(switchMap((source) => (source ? source.busy$ : of(false)))),
        { initialValue: false },
    );

    protected readonly labelKey = computed(
        () => this.bindLabel() ?? (this.viewSource()?.label as string | undefined) ?? 'label',
    );
    protected readonly valueKey = computed(() => this.bindValue() ?? (this.viewSource()?.value as string | undefined));
    protected readonly isSearchable = computed(() => this.searchable() ?? this.viewSource()?.searchable ?? true);
    protected readonly isBusy = computed(() => this.loading() || this._viewSourceBusy());

    private readonly _isRemoteSearch = computed(() => {
        const source = this.viewSource();
        return source ? !source.localSearch : !this.filterLocally();
    });

    private readonly _sourceItems = computed<readonly T[]>(() =>
        this.viewSource() ? (this._viewSourceData() ?? []) : (this.items() ?? []),
    );

    private readonly _values = computed<unknown[]>(() => {
        const value = this._value();
        if (this.multiple()) return Array.isArray(value) ? value : value == null ? [] : [value];
        return value == null ? [] : [value];
    });

    /** The selected items, in the order of the values. */
    protected readonly selectedItems = computed<T[]>(() => {
        const source = this._sourceItems();
        const known = this._knownItems();
        return this._values()
            .map(
                (value) =>
                    source.find((item) => this.keyOf(item) === value) ?? known.get(value) ?? this._fallbackItem(value),
            )
            .filter((item): item is T => item !== undefined);
    });

    protected readonly selectedLabel = computed(() =>
        this.selectedItems()
            .map((item) => this.labelOf(item))
            .join(', '),
    );

    /** The keys of the selected items for the listbox (only the rendered ones, the listbox drops the others). */
    protected readonly listboxValue = computed(() => {
        const rendered = new Set(this.visibleItems().map((item) => this.keyOf(item)));
        return this._values().filter((value) => rendered.has(value));
    });

    protected readonly visibleItems = computed<readonly T[]>(() => {
        const items = this._sourceItems();
        const term = this.searchTerm().trim().toLowerCase();
        if (!term || !this.isSearchable() || this._isRemoteSearch()) return items;
        return items.filter((item) => this.labelOf(item).toLowerCase().includes(term));
    });

    protected readonly groups = computed<ComboboxGroup<T>[]>(() => {
        const groupBy = this.groupBy();
        const items = this.visibleItems();
        if (!groupBy) return [{ label: null, id: this.baseId + '-group', items: [...items] }];
        const groups = new Map<string, T[]>();
        for (const item of items) {
            const label = String((item as Record<string, unknown>)?.[groupBy] ?? '');
            groups.set(label, [...(groups.get(label) ?? []), item]);
        }
        return Array.from(groups, ([label, groupItems], index) => ({
            label,
            id: `${this.baseId}-group-${index}`,
            items: groupItems,
        }));
    });

    /** The text in the input: the search text while searching, otherwise the selected item (single selection). */
    protected readonly inputText = computed(() =>
        this.multiple() || this.expanded() || this.searchTerm() ? this.searchTerm() : this.selectedLabel(),
    );

    protected readonly inputPlaceholder = computed(() =>
        this.multiple() && this.selectedItems().length ? '' : (this.formFieldPlaceholder() ?? this.placeholder() ?? ''),
    );

    constructor() {
        if (this._ngControl) this._ngControl.valueAccessor = this;

        toObservable(this.searchTerm)
            .pipe(
                skip(1),
                // switchMap instead of debounceTime: no pending search is flushed when the component is destroyed
                switchMap((term) => timer(250).pipe(map(() => term))),
                distinctUntilChanged(),
                takeUntilDestroyed(),
            )
            .subscribe((term) => {
                this.searchTextChange.emit(term);
                const source = untracked(() => this.viewSource());
                if (source && source.searchable !== false && !source.localSearch) {
                    source.filter({ [untracked(() => this.labelKey())]: term } as never);
                }
            });

        effect(() => {
            const expanded = this.expanded();
            const searchIcon = this.useSearchIconIfSearchable() && this.isSearchable();
            untracked(() => {
                if (!expanded) this.searchTerm.set('');
                if (!searchIcon) {
                    this._formFieldService?.updateIcon({
                        className: expanded ? arrowUpIconClassName : arrowDownIconClassName,
                    });
                }
                this._formFieldService?.setLoading(expanded && this.isBusy());
            });
        });

        effect(() => {
            const busy = this.isBusy();
            untracked(() => this._formFieldService?.setLoading(this.expanded() && busy));
        });

        effect(() => {
            const placeholder = this.placeholder();
            if (placeholder !== undefined) untracked(() => this._formFieldService?.setElementPlaceholder(placeholder));
        });

        effect(() => {
            const id = this.id();
            if (id !== undefined) untracked(() => this._formFieldService?.setId(id));
        });

        afterRenderEffect(() => {
            if (this.expanded()) this._listbox()?.scrollActiveItemIntoView();
        });
    }

    ngAfterViewInit() {
        const formField = this._formFieldService;
        if (!formField) return;
        const trigger = this._combobox()?.element ?? this.trigger().nativeElement;
        if (this._ngControl) formField.registerNgControl(this._ngControl, trigger);
        formField.setReadonlyValueFunction(() => this.selectedLabel());

        const searchIcon = this.useSearchIconIfSearchable() && this.isSearchable();
        formField.setIcon({
            component: searchIcon ? PuiIconSearchComponent : PuiIconArrowComponent,
            className: searchIcon ? '' : arrowDownIconClassName,
        });
        if (this.isSearchable()) {
            formField.setFocusedPlaceholder(this._translate.instant('Practices.Labels_Select_SearchText'));
        }

        formField.id$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((id) => {
            this.inputId.set(id);
            this.describedBy.set(
                [this.ariaDescribedby(), `${id}-error`, `${id}-description`].filter(Boolean).join(' '),
            );
        });
        formField.isRequired$
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((required) => this.required.set(!!required));
        formField.displayAsInvalid$
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((invalid) => this.displayAsInvalid.set(!!invalid));
        formField.placeholder$
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((placeholder) => this.formFieldPlaceholder.set(placeholder ?? null));
        formField.value$
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe((value) => formField.setClearable(this.clearable() && isDefinedAndNotEmptyArray(value)));
        formField.clear$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => this.clear());
    }

    writeValue(value: unknown): void {
        this._value.set(this.multiple() ? (Array.isArray(value) ? [...value] : value == null ? [] : [value]) : value);
    }

    registerOnChange(fn: (value: unknown) => void): void {
        this._onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this._onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
        if (isDisabled) this.expanded.set(false);
    }

    /** Removes the selection. */
    clear() {
        this._setValues([]);
        this.searchTerm.set('');
    }

    keyOf(item: T): unknown {
        const valueKey = this.valueKey();
        return valueKey && item != null && typeof item === 'object'
            ? (item as Record<string, unknown>)[valueKey]
            : item;
    }

    labelOf(item: T | undefined): string {
        if (item == null) return '';
        if (typeof item !== 'object') return String(item);
        return String((item as Record<string, unknown>)[this.labelKey()] ?? '');
    }

    protected isSelected(item: T): boolean {
        return this._values().includes(this.keyOf(item));
    }

    protected onInputValueChange(text: string) {
        if (!this.isSearchable()) return;
        this.searchTerm.set(text);
        if (text) this.expanded.set(true);
    }

    /** Called by the listbox; it only knows the rendered options, values that are not rendered are kept. */
    protected onListboxValueChange(keys: unknown[]) {
        const rendered = this.visibleItems();
        const renderedKeys = new Set(rendered.map((item) => this.keyOf(item)));
        const known = new Map(this._knownItems());
        rendered.filter((item) => keys.includes(this.keyOf(item))).forEach((item) => known.set(this.keyOf(item), item));
        this._knownItems.set(known);

        if (this.multiple()) {
            // Keep the order: values that are not rendered stay, rendered ones stay while selected, new ones go last
            const kept = this._values().filter((value) => !renderedKeys.has(value) || keys.includes(value));
            this._setValues([...kept, ...keys.filter((key) => !kept.includes(key))]);
        } else if (keys.length) {
            this._setValues([keys[keys.length - 1]]);
        }
    }

    /** Click or Enter in the listbox: a single selection closes the popup. */
    protected onCommit() {
        this.searchTerm.set('');
        if (!this.multiple()) {
            this.expanded.set(false);
        }
    }

    protected remove(item: T, event?: Event) {
        event?.stopPropagation();
        const key = this.keyOf(item);
        this._setValues(this._values().filter((value) => value !== key));
    }

    protected onKeydown(event: KeyboardEvent) {
        // Backspace in the empty search removes the last selected item (like ng-select's clearOnBackspace)
        if (event.key === 'Backspace' && !this.searchTerm() && this.clearable()) {
            const values = this._values();
            if (values.length) this._setValues(values.slice(0, -1));
        }
    }

    protected onTriggerClick() {
        if (!this.disabled()) this.expanded.set(true);
    }

    onFocusout(event: FocusEvent) {
        const next = event.relatedTarget as Node | null;
        if (next && this._elementRef.nativeElement.contains(next)) return;
        this._onTouched();
        this._formFieldService?.markAsTouched();
    }

    private _setValues(values: unknown[]) {
        const unique = values.filter((value, index) => values.indexOf(value) === index);
        const value = this.multiple() ? unique : (unique[0] ?? null);
        this._value.set(value);
        this._onChange(value);
    }

    /** Without `bindValue` the value is the item itself; with it, an unknown value has no item (yet). */
    private _fallbackItem(value: unknown): T | undefined {
        return this.valueKey() ? undefined : (value as T);
    }
}
