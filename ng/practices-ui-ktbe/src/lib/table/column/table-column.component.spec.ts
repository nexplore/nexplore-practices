import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { Observable, Subject } from 'rxjs';
import { PuibeTableComponent } from '../table.component';
import { PuibeTableColumnComponent } from './table-column.component';

class DelayedTranslateLoader implements TranslateLoader {
    readonly translations = new Subject<Record<string, string>>();

    getTranslation(): Observable<Record<string, string>> {
        return this.translations;
    }
}

@Component({
    standalone: true,
    imports: [PuibeTableComponent, PuibeTableColumnComponent],
    template: `
        <puibe-table>
            <puibe-table-column columnLabelKey="Labels.Name" />
            <puibe-table-column columnLabelKey="Labels.Count" [columnLabelKeyParams]="{ count: 3 }" />
        </puibe-table>
    `,
})
class TestHostComponent {}

describe('PuibeTableColumnComponent', () => {
    function setup() {
        const loader = new DelayedTranslateLoader();
        TestBed.configureTestingModule({
            providers: [provideTranslateService({ loader: { provide: TranslateLoader, useValue: loader } })],
        });
        const translate = TestBed.inject(TranslateService);
        const fixture = TestBed.createComponent(TestHostComponent);
        const labels = () =>
            Array.from(fixture.nativeElement.querySelectorAll('puibe-table-column') as NodeListOf<HTMLElement>).map(
                (column) => column.textContent?.trim()
            );
        return { loader, translate, fixture, labels };
    }

    it('should show the columnLabelKey translation once it is loaded and follow language changes', () => {
        const { loader, translate, fixture, labels } = setup();

        void translate.use('de');
        fixture.detectChanges();
        loader.translations.next({ 'Labels.Name': 'Name', 'Labels.Count': '{{count}} Stück' });
        fixture.detectChanges();

        expect(labels()).toEqual(['Name', '3 Stück']);

        void translate.use('fr');
        loader.translations.next({ 'Labels.Name': 'Nom', 'Labels.Count': '{{count}} pièces' });
        fixture.detectChanges();

        expect(labels()).toEqual(['Nom', '3 pièces']);
    });
});
