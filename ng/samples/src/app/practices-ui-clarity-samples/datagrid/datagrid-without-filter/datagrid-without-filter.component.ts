import { Component, ChangeDetectionStrategy } from '@angular/core';
import { createListViewSource, IListViewSource, OrderDirection } from '@nexplore/practices-ui';

import { userEndpointMock } from '../endpointMocks';
import { IUserListEntry } from '../model';

@Component({
    selector: 'app-datagrid-without-filter',
    templateUrl: './datagrid-without-filter.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
})
export class DatagridWithoutFilterComponent {
    public userSource: IListViewSource<IUserListEntry> = createListViewSource(
        userEndpointMock,

        { orderings: [{ field: 'lastname', direction: OrderDirection.Asc }] }
    );

    public trackById(index: number, item: IUserListEntry) {
        return item.id;
    }
}
