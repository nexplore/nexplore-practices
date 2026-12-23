import { Component, ChangeDetectionStrategy } from '@angular/core';
import {
    FilterableListViewSource,
    IFilterableListViewSource,
    IQueryParamsWithFilter,
    OrderDirection,
} from '@nexplore/practices-ui';

import { filterableUserEndpointMock } from '../endpointMocks';
import { IUserListEntry } from '../model';

interface IUserFilter {
    firstname?: string;
    lastname?: string;
}

@Component({
    selector: 'app-datagrid-with-filter',
    templateUrl: './datagrid-with-filter.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
})
export class DatagridWithFilterComponent {
    public userSource: IFilterableListViewSource<IUserListEntry, IUserFilter> = new FilterableListViewSource(
        (params: IQueryParamsWithFilter<IUserFilter>) => {
            return filterableUserEndpointMock(
                params.filter.firstname,
                params.filter.lastname,
                params.skip,
                params.take,
                params.orderings,
                true
            );
        },
        { orderings: [{ field: 'lastname', direction: OrderDirection.Asc }] }
    );

    public trackById(index: number, item: IUserListEntry) {
        return item.id;
    }

    public convertToUserFilter(filter: { property: string; value: string }[]): IUserFilter {
        const userFilter: IUserFilter = {};
        if (filter && filter.length) {
            for (const filterEntry of filter) {
                if (filterEntry.property === 'firstname') {
                    userFilter.firstname = filterEntry.value;
                } else if (filterEntry.property === 'lastname') {
                    userFilter.lastname = filterEntry.value;
                }
            }
        }

        return userFilter;
    }
}
