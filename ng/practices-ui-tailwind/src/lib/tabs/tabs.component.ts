import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, input, linkedSignal, output } from '@angular/core';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

export interface PuiTabSelectionItem {
    id: string;
    label: string;
}

@Component({
    standalone: true,
    selector: 'pui-tabs',
    templateUrl: './tabs.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, PuiIconArrowComponent],
})
export class PuiTabsComponent implements OnInit {
    activeClassNames = 'bg-bgdark text-white';

    readonly items = input<PuiTabSelectionItem[]>([]);

    readonly selectedItemId = input('');

    readonly ariaLabel = input('');

    readonly showBorder = input(true);

    readonly selectedItemChange = output<string>();

    /** The currently selected item id (bound via selectedItemId or changed by user interaction). */
    readonly currentSelectedItemId = linkedSignal(() => this.selectedItemId());

    ngOnInit() {
        if (!this.currentSelectedItemId() && this.items().length > 0) {
            this.onChange(this.items()[0].id);
        }
    }

    onChange(selectedItemId: string) {
        this.currentSelectedItemId.set(selectedItemId);
        this.selectedItemChange.emit(selectedItemId);
    }
}
