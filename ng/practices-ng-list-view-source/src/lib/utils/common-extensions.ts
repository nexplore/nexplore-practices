import { effect, signal, untracked } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { enhance } from '@nexplore/practices-ng-common-util';
import { subscriptionEffect, withEffects } from '@nexplore/practices-ng-signals';
import type { BehaviorSubject, Observable } from 'rxjs';
import { combineLatest } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import type { EnhancedListViewSource, IListResult, IListViewSource, WithMutableDataOptions } from '../types';
import { sortArrayByQueryParamsInMemory } from './list-result-util';

type ExtractData<TViewSource> = TViewSource extends IListViewSource<infer TData> ? TData : never;

export function enhanceWithMutableData<TViewSource extends IListViewSource<unknown>>(
    listViewSource: EnhancedListViewSource<TViewSource>,
    options?: WithMutableDataOptions
) {
    const source = listViewSource as EnhancedListViewSource<TViewSource> & {
        pageDataSubject: BehaviorSubject<ExtractData<TViewSource>[]>; // Make protected member public
    };

    const originalTotalCountSignal = source.totalCountSignal;
    const originalPage$: Observable<IListResult<ExtractData<TViewSource>>> = source.page$;
    let hasReadPageData = false;
    const pageDataSignal = withEffects(signal<ExtractData<TViewSource>[]>([]), (signal) => {
        // Write
        effect(() => {
            const value = signal();
            if (value && value !== source.pageDataSubject.value) {
                if (!options?.disableInMemorySorting) {
                    sortArrayByQueryParamsInMemory(value, source.getQueryParams());
                }

                untracked(() => source.pageDataSubject.next(value));
            }
        });

        // Read
        subscriptionEffect(() =>
            originalPage$.subscribe((page) =>
                untracked(() => {
                    signal.set(page?.data);
                    hasReadPageData = true;
                })
            )
        );
    });

    let hasReadTotalCount = false;
    const totalCountSignal = withEffects(signal<number>(originalTotalCountSignal()), (signal) => {
        // Read
        subscriptionEffect(() =>
            originalPage$.subscribe((page) =>
                untracked(() => {
                    signal.set(page?.total ?? 0);
                    hasReadTotalCount = true;
                })
            )
        );
    });
    const totalCount$ = toObservable(totalCountSignal).pipe(filter(() => hasReadTotalCount));

    return enhance(source, {
        pageDataSignal,
        totalCountSignal,
        page$: combineLatest([toObservable(pageDataSignal).pipe(filter(() => hasReadPageData)), totalCount$]).pipe(
            map(([data, total]) => ({ data, total }))
        ),
    });
}
