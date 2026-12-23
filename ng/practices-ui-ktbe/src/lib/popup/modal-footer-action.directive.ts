import { Directive, HostListener, Input } from '@angular/core';

import { PuibeModalService } from './modal.service';

@Directive({
    standalone: true,
    selector: 'button[puibeModalFooterAction], a[puibeModalFooterAction]',
})
export class PuibeModalFooterActionDirective {
    @HostListener('click')
    public onClick() {
        if (this.shouldClose) {
            this._puibeModalService.closeRef();
        }
    }

    @Input()
    public shouldClose = true;

    constructor(private readonly _puibeModalService: PuibeModalService) {}
}
