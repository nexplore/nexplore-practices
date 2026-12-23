import { maybeAsyncToObservable } from '@nexplore/practices-ng-common-util';
import { map } from 'rxjs/operators';
import { SelectViewSource } from '../implementation/select-view-source';
import type { EnhancedListViewSource, IListResult, IQueryParamsWithFilter } from '../types';
import { enhanceListViewSource, getDefaultQueryParams } from '../utils/internal-util';
import type { SelectViewSourceFilterType, SelectViewSourceLabelKey, TypedSelectViewSourceConfig } from './types';

/* @internal */
export function createSelectViewSourceInternal<
    TData,
    TLabelKey extends SelectViewSourceLabelKey<TData> = SelectViewSourceLabelKey<TData>,
    TQueryParams = TData,
    TFilter extends SelectViewSourceFilterType<TData, TLabelKey> = SelectViewSourceFilterType<TData, TLabelKey>,
    TOrdering = TData,
>(
    config: TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams, TOrdering>
): EnhancedListViewSource<SelectViewSource<TData, TFilter>> {
    const viewSource = new SelectViewSource<TData, TFilter>(
        {
            ...config,
        },
        (params) =>
            maybeAsyncToObservable(config.loadFn(params)).pipe(
                map((result) =>
                    result?.data
                        ? (result as IListResult<TData>)
                        : {
                              data: [] as TData[],
                              total: result?.total ?? 0,
                          }
                )
            ),
        getDefaultQueryParams(config) as unknown as Partial<IQueryParamsWithFilter<TFilter>>
    );

    return enhanceListViewSource(viewSource);
}
