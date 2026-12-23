import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { PuibeContainerDirective } from '../common/container.directive';
import { NgClass } from '@angular/common';

@Component({
    standalone: true,
    selector: 'puibe-footer',
    templateUrl: './footer.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PuibeContainerDirective, TranslatePipe, NgClass],
})
export class PuibeFooterComponent {
    /**
     * Sets the breakpoint for when the items should be aligned horizontally and not be wrapping anymore.
     */
    @Input()
    public flexBreakpoint: 'md' | 'lg' = 'md';
}
