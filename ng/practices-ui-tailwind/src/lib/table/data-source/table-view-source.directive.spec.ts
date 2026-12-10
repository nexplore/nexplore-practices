import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it } from '@jest/globals';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IQueryParams, OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PUI_TABLE } from '../index';
import { TableViewSource } from '../table-view-source';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Person {
    name: string;
}

const PEOPLE: Person[] = ['Mara', 'Jonas', 'Alice', 'Bruno', 'Chiara'].map((name) => ({ name }));

function createSource(requests: IQueryParams[]) {
    return new TableViewSource<Person>({ columns: ['name'] }, (params) => {
        requests.push(params);
        const ordering = params.orderings?.[0];
        const sorted = ordering
            ? [...PEOPLE].sort(
                  (a, b) => a.name.localeCompare(b.name) * (ordering.direction === OrderDirection.Desc ? -1 : 1),
              )
            : PEOPLE;
        const skip = params.skip ?? 0;
        return of({ data: sorted.slice(skip, params.take ? skip + params.take : undefined), total: PEOPLE.length });
    });
}

describe('[puiTableViewSource]', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('shows the rows of the source and lets the source sort and page', async () => {
        const requests: IQueryParams[] = [];
        @Component({
            imports: [PUI_TABLE],
            template: `
                <pui-table [puiTableViewSource]="source">
                    <pui-column name="name" label="Name" sortable />
                    <pui-table-pagination pageSize="2" />
                </pui-table>
            `,
        })
        class Host {
            source = createSource(requests);
        }
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(Host);
        // The view source debounces its requests
        const settle = async () => {
            await fixture.whenStable();
            await new Promise((resolve) => setTimeout(resolve, 350));
            await fixture.whenStable();
        };
        await settle();
        const root = fixture.nativeElement as HTMLElement;
        const names = () => Array.from(root.querySelectorAll('tbody td')).map((td) => td.textContent?.trim());

        expect(names()).toEqual(['Mara', 'Jonas']);
        expect(root.querySelector('table')?.getAttribute('aria-rowcount')).toBe('6');

        root.querySelector<HTMLButtonElement>('.pagination-next')!.click();
        await settle();
        expect(names()).toEqual(['Alice', 'Bruno']);
        expect(requests.at(-1)).toMatchObject({ skip: 2, take: 2 });

        root.querySelector<HTMLButtonElement>('th button')!.click();
        await settle();
        // Sorting is done by the source and goes back to the first page
        expect(requests.at(-1)).toMatchObject({
            skip: 0,
            take: 2,
            orderings: [{ field: 'name', direction: OrderDirection.Asc }],
        });
        expect(names()).toEqual(['Alice', 'Bruno']);
        expect(root.querySelector('th')?.getAttribute('aria-sort')).toBe('ascending');
        expect(fixture.componentInstance.source.columns.name?.sortDir).toBe(OrderDirection.Asc);
    });
});
