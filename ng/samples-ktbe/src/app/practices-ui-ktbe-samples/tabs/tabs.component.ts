import { AsyncPipe, JsonPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { PuibeDetailPageDirective, PuibeTabsComponent, PuibeTabSelectionItem } from '@nexplore/practices-ui-ktbe';
import { BehaviorSubject } from 'rxjs';

@Component({
    standalone: true,
    selector: 'app-tabs',
    templateUrl: './tabs.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PuibeTabsComponent, JsonPipe, AsyncPipe, PuibeDetailPageDirective],
})
export class TabsComponent {
    public items: Array<PuibeTabSelectionItem> = [
        { label: 'Lorem Ipsum', id: '1' },
        { label: 'Dolor sit amet', id: '2' },
        { label: 'consectetur adipiscing elit', id: '3' },
    ];

    public selectedElement$ = new BehaviorSubject<PuibeTabSelectionItem>(this.items[2]);

    public onChange(id: string) {
        const found = this.items.find((element) => element.id === id);
        this.selectedElement$.next(found);
    }
}
