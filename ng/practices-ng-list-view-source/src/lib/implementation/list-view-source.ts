import type { Observable } from 'rxjs';
import { BehaviorSubject, combineLatest, defer, EMPTY } from 'rxjs';
import {
    catchError,
    debounceTime,
    distinctUntilChanged,
    filter,
    finalize,
    map,
    share,
    switchMap,
    take,
    tap,
} from 'rxjs/operators';
import type {
    IFilterableListViewSource,
    IListResult,
    IListViewSource,
    IOrdering,
    IQueryParams,
    IQueryParamsWithFilter,
} from '../types';

export class ListViewSource<TData> implements IListViewSource<TData> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected member of an exported class, the filter type is not a type parameter of ListViewSource, see #161
    protected nonPartialDefaults: IQueryParams | IQueryParamsWithFilter<any>;

    protected busySubject = new BehaviorSubject<boolean>(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected member of an exported class, errors are untyped, see #161
    protected errorSubject = new BehaviorSubject<any>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected member of an exported class, the filter type is not a type parameter of ListViewSource, see #161
    protected queryParamsSubject = new BehaviorSubject<IQueryParams | IQueryParamsWithFilter<any>>({});

    protected pageDataSubject = new BehaviorSubject<TData[]>([]);
    protected prefetchedDataSubject = new BehaviorSubject<TData[]>([]);

    public busy$ = this.busySubject.asObservable();
    public error$ = this.errorSubject.asObservable();
    public queryParams$ = defer(() => this.getQueryParams$(this.queryParamsSubject.asObservable()));

    public page$ = defer(() => this.getQueryParams$(this.queryParamsSubject)).pipe(
        debounceTime(300),
        switchMap((e) => this.changePage(e)),
        tap((newResult) => {
            this.pageDataSubject.next(newResult.data);
            this.prefetchedDataSubject.next([]);
        }),
        share()
    );

    public pageData$ = combineLatest([this.page$, this.pageDataSubject]).pipe(
        distinctUntilChanged(),
        map(() => {
            return this.pageDataSubject.value;
        })
    );

    constructor(
        private loadFn: (params: IQueryParams) => Observable<IListResult<TData>>,
        defaults: Partial<IQueryParams> = {}
    ) {
        this.nonPartialDefaults = { skip: 0, take: 15, orderings: [], includeTotal: true, ...defaults };
        this.queryParamsSubject.next(this.nonPartialDefaults);
    }

    public fetchAllData(): Observable<IListResult<TData>> {
        return this.busy$.pipe(
            filter((busy) => !busy),
            take(1),
            switchMap(() => this.fetchData({ ...this.getQueryParams(), skip: 0, take: undefined }))
        );
    }

    public getQueryParams(): IQueryParams | undefined {
        return this.queryParamsSubject.value;
    }

    public sort(orderings: IOrdering[]) {
        this.updatePage({ orderings });
    }

    public page(skip: number, take: number) {
        this.updatePage({ skip, take });
    }

    public prefetchNextPage(skip: number, take: number, isLastPrefetch = false) {
        this.applyPrefetched();
        return this.prefetchData({ skip, take, includeTotal: false }).pipe(
            tap(() => isLastPrefetch && this.applyPrefetched())
        );
    }

    private prefetchData(params: Partial<IQueryParams | IQueryParamsWithFilter<unknown>>) {
        const newParams = { ...this.nonPartialDefaults, ...this.getQueryParams(), ...params };
        return this.fetchData(newParams).pipe(
            take(1),
            tap((newData) => this.prefetchedDataSubject.next([...this.prefetchedDataSubject.value, ...newData.data]))
        );
    }

    private applyPrefetched() {
        this.pageDataSubject.next([...this.pageDataSubject.value, ...this.prefetchedDataSubject.value]);
        this.prefetchedDataSubject.next([]);
    }

    public refresh() {
        this.updatePage({});
    }

    public reset() {
        this.updatePage(this.nonPartialDefaults);
    }

    public update(params: Partial<IQueryParams>) {
        this.updatePage(params);
    }

    protected getQueryParams$(queryParams$: Observable<IQueryParams>) {
        return queryParams$;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected method of an exported class, the filter type is not a type parameter of ListViewSource, see #161
    protected updatePage(params: Partial<IQueryParams | IQueryParamsWithFilter<any>>) {
        const newParams = { ...this.nonPartialDefaults, ...this.getQueryParams(), ...params };
        this.queryParamsSubject.next(newParams);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected method of an exported class, the filter type is not a type parameter of ListViewSource, see #161
    protected changePage(params: IQueryParams | IQueryParamsWithFilter<any>) {
        return this.fetchData(params);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: protected method of an exported class, the filter type is not a type parameter of ListViewSource, see #161
    protected fetchData(params: IQueryParams | IQueryParamsWithFilter<any>) {
        this.busySubject.next(true);
        this.errorSubject.next(null);

        return this.loadFn(params).pipe(
            catchError((err: unknown) => {
                this.errorSubject.next(err);
                this.busySubject.next(false);

                return EMPTY;
            }),
            tap(() => this.busySubject.next(false)),
            finalize(() => this.busySubject.next(false))
        );
    }
}

export class FilterableListViewSource<TData, TFilter>
    extends ListViewSource<TData>
    implements IFilterableListViewSource<TData, TFilter>
{
    public override queryParams$ = defer(() =>
        this.getQueryParams$(this.queryParamsSubject.asObservable())
    ) as Observable<IQueryParamsWithFilter<TFilter>>;

    /**
     * Stream of the current filter object, only emits if changed
     */
    public filter$ = this.queryParams$.pipe(
        map((p) => p.filter),
        distinctUntilChanged((prev, current) => prev === current)
    );

    constructor(
        loadFn: (params: IQueryParamsWithFilter<TFilter>) => Observable<IListResult<TData>>,
        defaults: Partial<IQueryParamsWithFilter<TFilter>> = {}
    ) {
        super(loadFn as (params: IQueryParams) => Observable<IListResult<TData>>, {
            // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- TS cannot type the empty default filter as the type parameter TFilter
            filter: {} as TFilter,
            ...defaults,
        });
    }

    public filter(filter: TFilter) {
        return this.updatePage({ filter, skip: 0 });
    }

    public override update(params: Partial<IQueryParamsWithFilter<TFilter>>): void {
        this.updatePage(params);
    }

    public override getQueryParams(): IQueryParamsWithFilter<TFilter> | undefined {
        return this.queryParamsSubject.value as IQueryParamsWithFilter<TFilter>;
    }
}
