import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, ViewChild, inject } from '@angular/core';
import {
    PuibeExpansionPanelComponent,
    PuibeTeaserComponent,
    PuibeTwoColumnNavComponent,
} from '@nexplore/practices-ui-ktbe';

@Component({
    standalone: true,
    selector: 'app-expansion-panels',
    templateUrl: './expansion-panels.component.html',
    imports: [PuibeExpansionPanelComponent, PuibeTwoColumnNavComponent, PuibeTeaserComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpansionPanelsComponent {
    private readonly renderer = inject(Renderer2);

    @ViewChild('twoColumnNavContent', { static: true }) public twoColumnNavContent: ElementRef<HTMLDivElement>;

    public addSpacerBetweenHeadings() {
        const addClasses =
            (element: HTMLElement) =>
            (...classes: string[]) => {
                classes.forEach((c) => this.renderer.addClass(element, c));
            };

        Array.from(this.twoColumnNavContent.nativeElement.children).forEach((child) => {
            if (child.tagName === 'DIV') {
                const spacer = this.renderer.createElement('span');
                addClasses(spacer)('bg-light-gray', 'block', 'font-light', 'p-10', 'my-1');
                this.renderer.setProperty(spacer, 'innerText', 'Spacer');
                this.renderer.insertBefore(this.twoColumnNavContent.nativeElement, spacer, child);
            }
        });
    }

    public removeSpacersBetweenHeadings() {
        Array.from(this.twoColumnNavContent.nativeElement.children)
            .filter((child) => child.tagName === 'SPAN')
            .forEach((spacer) => {
                this.twoColumnNavContent.nativeElement.removeChild(spacer);
            });
    }
}
