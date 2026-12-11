import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    OnInit,
    input,
    linkedSignal,
    output,
    viewChildren,
} from '@angular/core';

export interface PuiTabSelectionItem {
    id: string;
    label: string;
    disabled?: boolean;
    /** Optional `id` of the associated tabpanel element for `aria-controls`. */
    controls?: string;
}

export type PuiTabsOrientation = 'horizontal' | 'vertical';

@Component({
    selector: 'pui-tabs',
    templateUrl: './tabs.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-tabs',
        '[attr.data-orientation]': 'orientation()',
        '[attr.data-bordered]': "showBorder() ? 'true' : 'false'",
        '(keydown)': 'onKeydown($event)',
    },
})
export class PuiTabsComponent implements OnInit {
    private readonly _tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

    readonly items = input<readonly PuiTabSelectionItem[]>([]);

    readonly selectedItemId = input('');

    readonly ariaLabel = input('');

    readonly orientation = input<PuiTabsOrientation>('horizontal');

    readonly showBorder = input(true);

    readonly selectedItemChange = output<string>();

    /** The currently selected item id (bound via `selectedItemId` or updated by user interaction). */
    readonly currentSelectedItemId = linkedSignal(() => this.selectedItemId());

    ngOnInit(): void {
        if (!this.currentSelectedItemId()) {
            const firstEnabled = this.items().find((item) => !item.disabled);
            if (firstEnabled) {
                this.select(firstEnabled);
            }
        }
    }

    protected isSelected(itemId: string): boolean {
        return itemId === this.currentSelectedItemId();
    }

    protected select(item: PuiTabSelectionItem): void {
        if (item.disabled) {
            return;
        }
        this.currentSelectedItemId.set(item.id);
        this.selectedItemChange.emit(item.id);
    }

    protected onKeydown(event: KeyboardEvent): void {
        const items = this.items();
        if (items.length === 0) {
            return;
        }

        const isVertical = this.orientation() === 'vertical';
        const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';
        const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';

        if (event.key !== nextKey && event.key !== prevKey && event.key !== 'Home' && event.key !== 'End') {
            return;
        }

        const enabledIndices = items
            .map((item, idx) => (item.disabled ? -1 : idx))
            .filter((idx) => idx >= 0);

        if (enabledIndices.length === 0) {
            return;
        }

        event.preventDefault();

        const currentIndex = items.findIndex((item) => item.id === this.currentSelectedItemId());
        const enabledPos = enabledIndices.indexOf(currentIndex);

        let targetIndex: number;
        if (event.key === 'Home') {
            targetIndex = enabledIndices[0];
        } else if (event.key === 'End') {
            targetIndex = enabledIndices[enabledIndices.length - 1];
        } else if (event.key === nextKey) {
            targetIndex = enabledIndices[(enabledPos + 1) % enabledIndices.length];
        } else {
            targetIndex = enabledIndices[(enabledPos - 1 + enabledIndices.length) % enabledIndices.length];
        }

        const targetItem = items[targetIndex];
        if (targetItem) {
            this.select(targetItem);
            this._tabButtons()[targetIndex]?.nativeElement.focus();
        }
    }
}
