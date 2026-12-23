import { Component, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { createListViewSource, IListViewSource, OrderDirection, StatusService } from '@nexplore/practices-ui';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { listEndpointMock } from '../endpointMock';

@Component({
    selector: 'app-list-view-source',
    templateUrl: './list-view-source.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
})
export class ListViewSourceComponent implements OnDestroy {
    public lastRequestedApiUrl: string;
    public listViewSource: IListViewSource<string>;

    private destroy$ = new Subject<void>();

    constructor(private statusService: StatusService) {
        this.listViewSource = this.statusService.registerListViewSource(
            createListViewSource(listEndpointMock, { take: 30 })
        );
    }

    public ngOnDestroy() {
        this.destroy$.next();
    }

    public attach() {
        this.listViewSource.pageData$
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => (this.lastRequestedApiUrl = data[0]));
    }

    public toggleSort() {
        let { orderings } = this.listViewSource.getQueryParams();
        if (orderings.length) {
            if (orderings[0].direction === OrderDirection.Asc) {
                orderings[0].direction = OrderDirection.Desc;
            } else {
                orderings[0].direction = OrderDirection.Asc;
            }
        } else {
            orderings = [{ field: 'FirstName', direction: OrderDirection.Asc }];
        }

        this.listViewSource.sort(orderings);
    }

    public page() {
        const { skip, take } = this.listViewSource.getQueryParams();
        this.listViewSource.page(skip + take, take);
    }

    public fetchAll() {
        this.listViewSource.fetchAllData().subscribe((listResult) => (this.lastRequestedApiUrl = listResult.data[0]));
    }

    public refresh() {
        this.listViewSource.refresh();
    }

    public reset() {
        this.listViewSource.reset();
    }

    public update() {
        this.listViewSource.update({
            skip: 30,
            take: 45,
            orderings: [{ field: 'LastName', direction: OrderDirection.Asc }],
        });
    }
}
