import { NgClass } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    OnInit,
    Renderer2,
    ViewEncapsulation,
    inject,
    linkedSignal,
    input,
    output,
    viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';

import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

export interface PuiTabSelectionItem {
    id: string;
    label: string;
}

@Component({
    standalone: true,
    selector: 'pui-tabs',
    templateUrl: './tabs.component.html',
    styleUrls: ['./tabs.component.css', '../select/select.directive.css'],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, NgSelectModule, FormsModule, PuiIconArrowComponent],
})
export class PuiTabsComponent implements OnInit {
    private renderer = inject(Renderer2);

    activeClassNames = 'bg-bgdark text-white';

    readonly items = input<PuiTabSelectionItem[]>([]);

    readonly selectedItemId = input('');

    readonly ariaLabel = input('');

    readonly showBorder = input(true);

    readonly selectedItemChange = output<string>();

    readonly arrowIcon = viewChild<ElementRef<HTMLDivElement>>('arrow');

    /** The currently selected item id (bound via selectedItemId or changed by user interaction). */
    readonly currentSelectedItemId = linkedSignal(() => this.selectedItemId());

    ngOnInit() {
        if (!this.currentSelectedItemId() && this.items().length > 0) {
            this.onChange(this.items()[0].id);
        }
    }

    onOpen() {
        const arrowIcon = this.arrowIcon();
        if (!arrowIcon) return;
        this.renderer.removeClass(arrowIcon.nativeElement, 'rotate-0');
        this.renderer.addClass(arrowIcon.nativeElement, 'rotate-180');
    }

    onClose() {
        const arrowIcon = this.arrowIcon();
        if (!arrowIcon) return;
        this.renderer.removeClass(arrowIcon.nativeElement, 'rotate-180');
        this.renderer.addClass(arrowIcon.nativeElement, 'rotate-0');
    }

    onChange(selectedItemId: string) {
        this.currentSelectedItemId.set(selectedItemId);
        this.selectedItemChange.emit(selectedItemId);
    }
}
