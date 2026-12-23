import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { MaybeAsync } from '@angular/router';
import { firstValueFromMaybeAsync, isObjDeepEqual, subscribeAndForget } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { defer, firstValueFrom, skip, timer } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import type { TableViewSource } from '../implementation/table-view-source';
import type { IListResult, IQueryParams, TypedQueryParamsWithFilter } from '../types';
import type { HasTypedQueryParams } from '../types-internal';
import { getDefaultQueryParams } from '../utils/internal-util';
import type { Extensions, ExtractDataTypeFrom, ExtractFilterTypeFrom } from './extensions';
// eslint-disable-next-line import-x/no-cycle -- fluent builder: the view source and its extensions only reference each other inside functions.
import { createExtendableTableViewSource } from './extensions';
import type {
    TableViewSourceWithSignals,
    TypedTableViewSourceConfig,
    TypedTableViewSourceConfigPartial,
} from './types';

export type PersistParamsConfig<TFilter, TData> = {
    /**
     * The filter form, whose value changes will update the filter params of the TableViewSource.
     */
    persistParams: {
        /**
         * Saves the query params to a persistent storage.
         * @param params
         */
        save: (params: TypedQueryParamsWithFilter<TFilter, TData>) => MaybeAsync<void>;

        /**
         * Loads the query params from a persistent storage.
         */
        load: () => MaybeAsync<TypedQueryParamsWithFilter<TFilter, TData>>;
    };
};

/**
 * Creates a TableViewSource that is typed and is connected to a filter form.
 *
 * - Allows to bind a filter `FormGroup` to the `TableViewSource`, which will automatically update its filter params when the form changes.
 *
 * Note: Must be created within a injection context (e.g. constructor of a component or service).
 *
 * Example:
 * ```ts
 *
 * export function persistParamsInCurrentNavigation(): {
 *     save: (queryParams: any) => void; load: () => any
 * } {
 *     const location = inject(NgLocation);
 *     return {
 *       save: (queryParams: any) => {
 *           location.replaceState(location.path(true), window.location.search, {
 *               ...(location.getState() as any),
 *               queryParams,
 *           });
 *       },
 *       load: () => {
 *           const state = location.getState() as any;
 *           return state.queryParams;
 *       },
 *     };
 * }
 *
 *
 * readonly myTableViewSource = tableViewSource.withPersistedParams({
 *     columns: [
 *         { fieldName: 'referenceNumber', columnLabelKey: 'Labels.AssessmentReferenceNumber' },
 *         { fieldName: 'currentStateDisplayName', columnLabelKey: 'Labels.Status' },
 *         { fieldName: 'isIhpAssessment', columnLabelKey: 'Labels.BusinessType' },
 *         { fieldName: 'createdOn', columnLabelKey: 'Labels.CreatedOn' },
 *     ],
 *     sortBy: 'createdOn',
 *     loadFn: (params) => {
 *         return this._api.getAssessmentListEntries(params.skip, params.take, params.orderings, params.includeTotal, params.filter);
 *     },
 *     persistParams: persistParamsInCurrentNavigation(),
 * });
 * ```
 */
export function createTableViewSourceWithPersistedParams<
    TData,
    TFilter,
    TResult extends Partial<IListResult<TData>>,
    TOrdering = TData,
>(
    config: PersistParamsConfig<TFilter, TData> & TypedTableViewSourceConfig<TData, TResult, TFilter, TOrdering>
): TableViewSourceWithSignals<TData, TFilter> & Extensions {
    const tableViewSource = createExtendableTableViewSource<TData, TFilter>(
        config,
        config.loadFn,
        getDefaultQueryParams(config as HasTypedQueryParams<TFilter, TOrdering>)
    );

    extendWithPersistedParams.call(tableViewSource, config);

    return tableViewSource;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of the partial config, `Record<string, unknown>` would reject interfaces, see #161
export function createdTypedWithPersistedParamsFactory<TData, TPartialConfig extends Record<string, any> = {}>(
    partialConfig?: TPartialConfig
) {
    return <TFilter, TResult extends Partial<IListResult<TData>>, TOrdering = TData>(
        config: PersistParamsConfig<TFilter, TData> &
            TypedTableViewSourceConfigPartial<TData, TResult, TFilter, TOrdering, TPartialConfig>
    ): TableViewSourceWithSignals<TData, TFilter> & Extensions => {
        const fullConfig = { ...partialConfig, ...config };
        return createTableViewSourceWithPersistedParams(
            fullConfig as unknown as PersistParamsConfig<TFilter, TData> &
                TypedTableViewSourceConfig<TData, TResult, TFilter, TOrdering>
        );
    };
}

/**
 * Extends the TableViewSource with the ability to persist the query parameters.
 *
 * Example:
 * ```ts
 * export function persistParamsInCurrentNavigation(): PersistParamsConfig {
 *     const location = inject(NgLocation);
 *     return {
 *         persistParams: {
 *             save: (queryParams: any) => {
 *                 location.replaceState(location.path(true), window.location.search, {
 *                     ...(location.getState() as any),
 *                     queryParams,
 *                 });
 *             },
 *             load: () => {
 *                 const state = location.getState() as any;
 *                 return state.queryParams;
 *             },
 *         },
 *     };
 * }
 *
 * protected readonly myTableViewSource = tableViewSource.with...({...})
 *                      .withPersistedParams(persistParamsInCurrentNavigation());
 * ```
 *
 * @param config A object containing the persistParams object with the save and load functions.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of the withPersistedParams extension, matches table view sources of every type, see #161
export function extendWithPersistedParams<TTableViewSource extends TableViewSource<any, any>>(
    this: TTableViewSource,
    config: PersistParamsConfig<ExtractFilterTypeFrom<TTableViewSource>, ExtractDataTypeFrom<TTableViewSource>>
): TTableViewSource {
    if (config.persistParams) {
        const destroyRef = inject(DestroyRef);
        subscribeAndForget(
            defer(async () => {
                // Get initial list state
                const latestPersistedParams: IQueryParams | null = await firstValueFromMaybeAsync(
                    config.persistParams.load()
                );
                trace(
                    'ListViewSource',
                    'tableViewSourceWithPersistedParams',
                    'loading initial query params',
                    latestPersistedParams,
                    this
                );
                if (latestPersistedParams) {
                    await firstValueFrom(timer(0)); // First timer is needed so that the ui notices the change

                    trace('ListViewSource', 'tableViewSourceWithPersistedParams', 'apply loaded query params', {
                        latestPersistedParams,
                        current: this.getQueryParams(),
                    });

                    this.update(latestPersistedParams);
                    await firstValueFrom(timer(0)); // Second timer is needed so the queryParams$ subscription below doesn't get triggered unnecessarily.
                }

                subscribeAndForget(
                    this.queryParams$.pipe(
                        skip(1),
                        distinctUntilChanged((a, b) => {
                            return isObjDeepEqual(a, b, { maximumDepth: 3 });
                        }),
                        debounceTime(100),
                        switchMap((queryParams) => {
                            if (!isObjDeepEqual(queryParams, latestPersistedParams, { maximumDepth: 3 })) {
                                trace('ListViewSource', 'tableViewSourceWithPersistedParams', 'persist query params', {
                                    queryParams,
                                    latestPersistedParams,
                                });
                                return firstValueFromMaybeAsync(
                                    config.persistParams.save(
                                        queryParams as TypedQueryParamsWithFilter<
                                            ExtractFilterTypeFrom<TTableViewSource>,
                                            ExtractDataTypeFrom<TTableViewSource>
                                        >
                                    )
                                );
                            } else {
                                return Promise.resolve();
                            }
                        }),
                        takeUntilDestroyed(destroyRef)
                    )
                );
            })
        );
    }

    return this;
}
