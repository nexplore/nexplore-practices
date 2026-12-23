import { Component, EventEmitter, HostListener, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuibeIconKtbeLogoComponent } from '../icons/icon-ktbe-logo.component';

@Component({
    standalone: true,
    selector: 'puibe-header-logo',
    templateUrl: './header-logo.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, PuibeIconKtbeLogoComponent],
})
export class PuibeHeaderLogoComponent {
    @HostListener('click', ['$event'])
    public onItemClick(ev: MouseEvent) {
        const element = ev.composedPath().find((t) => t instanceof HTMLAnchorElement) as HTMLAnchorElement;
        if (element) {
            this.clickLink.emit(ev);
        }
    }

    @Input()
    public link = '/';

    @Input()
    public image: string;

    @Input()
    public alt: string;

    @Input()
    public caption: string;

    @Output()
    public clickLink = new EventEmitter<MouseEvent>();
}
