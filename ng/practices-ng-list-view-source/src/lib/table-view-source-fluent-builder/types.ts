import type { Type } from '@angular/core';
import type { FormGroup } from '@angular/forms';
import type { MaybeAsync } from '@angular/router';
import type { FormGroupValues, TypedPartialFormGroup, TypedPartialFormGroupValues } from '@nexplore/practices-ng-forms';
import type { TableViewSource } from '../implementation/table-view-source';
import type {
    EnhancedListViewSource,
    IListResult,
    IQueryParamsWithFilter,
    TableColumnDefinitions,
    TableColumnItem,
    TableViewSourceConfig,
} from '../types';
import type { HasTypedQueryParams } from '../types-internal';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of an exported type, accepts list results of every data type, see #161
export type Data<TResult extends Partial<IListResult<any>>> = TResult extends IListResult<infer T> ? T : never;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of an exported type, accepts list results of every data type, see #161
export type TypedTableViewSourceFilter<TForm, TResult extends Partial<IListResult<any>>> =
    TForm extends TypedPartialFormGroup<Data<TResult>>
        ? TypedPartialFormGroupValues<TForm, Data<TResult>>
        : TForm extends FormGroup
          ? FormGroupValues<TForm>
          : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: filter type of an exported type for forms that are no FormGroup, see #161
            any;

type TypedTableViewSourceConfigCore<TData, TResult extends Partial<IListResult<TData>>, TFilter, TOrdering> = Omit<
    TableViewSourceConfig<TData>,
    'columns'
> & {
    /** Type is used solely for type inference. Unfortunately, typescript cannot properly infer the type without it */
    type?: Type<TData> | 'no-infer';

    /** Type is used solely for type inference of the orderings. Unfortunately, typescript cannot properly infer the type without it */
    orderingType?: Type<TOrdering> | 'no-infer';

    /**
     * The column configuration for the table.
     */
    columns?: NoInfer<Array<keyof TData> | Array<TableColumnItem<TData>> | TableColumnDefinitions<Partial<TData>>>;

    /**
     * The function to load the data.
     */
    loadFn: (params: IQueryParamsWithFilter<TFilter>) => MaybeAsync<TResult>;
};

export type TypedTableViewSourceConfig<
    TData,
    TResult extends Partial<IListResult<TData>>,
    TFilter,
    TOrdering,
> = TypedTableViewSourceConfigCore<TData, TResult, TFilter, TOrdering> & HasTypedQueryParams<TFilter, TOrdering>;

export type TypedTableViewSourceConfigPartial<
    TData,
    TResult extends Partial<IListResult<TData>>,
    TFilter,
    TOrdering,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of an exported type, `Record<string, unknown>` would reject interfaces, see #161
    TOmit extends Record<string, any> | {},
> = Omit<TypedTableViewSourceConfigCore<TData, TResult, TFilter, TOrdering>, keyof TOmit> &
    HasTypedQueryParams<TFilter, TOrdering>;

export type TypedTableViewSourceConfigWithoutLoadFn<
    TData,
    TResult extends IListResult<TData>,
    TFilter,
    TOrdering,
> = Omit<TypedTableViewSourceConfig<TData, TResult, TFilter, TOrdering>, 'loadFn'> & {
    /** Type is used solely for type inference. Unfortunately, typescript cannot properly infer the type without it */
    type?: Type<TData> | 'no-infer';

    /** Type is used solely for type inference of the orderings. Unfortunately, typescript cannot properly infer the type without it */
    orderingType?: Type<TOrdering> | 'no-infer';

    /**
     * The column configuration for the table.
     */
    columns?: NoInfer<Array<keyof TData> | Array<TableColumnItem<TData>> | TableColumnDefinitions<Partial<TData>>>;
} & HasTypedQueryParams<TFilter, TOrdering>;

export type TableViewSourceWithSignals<TData, TFilter> = EnhancedListViewSource<TableViewSource<TData, TFilter>>;
