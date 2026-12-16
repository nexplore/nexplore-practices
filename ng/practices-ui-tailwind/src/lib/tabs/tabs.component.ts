import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    TemplateRef,
    afterRenderEffect,
    effect,
    input,
    model,
    output,
    viewChildren,
} from '@angular/core';
import { injectRouteSelection } from '../util/route-selection';

export interface PuiTabSelectionItem {
    id: string;
    label: string;
    tabId?: string;
    disabled?: boolean;
    /** Optional `id` of the associated tabpanel element for `aria-controls`. */
    controls?: string;
}

export type PuiTabsOrientation = 'horizontal' | 'vertical';

@Component({
    selector: 'pui-tabs',
    imports: [NgTemplateOutlet],
    templateUrl: './tabs.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-tabs',
        '[attr.data-orientation]': 'orientation()',
        '[attr.data-bordered]': "showBorder() ? 'true' : 'false'",
        '(keydown)': 'onKeydown($event)',
    },
})
export class PuiTabsComponent {
    private readonly _tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

    readonly items = input<readonly PuiTabSelectionItem[]>([]);
    readonly tabTemplate = input<TemplateRef<{ $implicit: PuiTabSelectionItem; selected: boolean }>>();

    readonly selectedItemId = model('');
    readonly routeParam = input<string>();
    private readonly route = injectRouteSelection(this.routeParam);

    readonly ariaLabel = input('');

    readonly orientation = input<PuiTabsOrientation>('horizontal');

    readonly showBorder = input(true);

    readonly selectedItemChange = output<string>();

    readonly currentSelectedItemId = this.selectedItemId;

    constructor() {
        effect(() => {
            const items = this.items();
            const requested = this.route.value();
            if (requested !== undefined) {
                const target =
                    items.find((item) => item.id === requested && !item.disabled) ??
                    items.find((item) => !item.disabled);
                if (target) {
                    this.activate(target);
                    if (requested !== null && requested !== target.id) this.route.navigate(target.id, true);
                }
                return;
            }
            const selected = this.selectedItemId();
            if (!items.some((item) => item.id === selected && !item.disabled)) {
                const first = items.find((item) => !item.disabled);
                if (first) this.select(first);
            }
        });

        afterRenderEffect(() => {
            const index = this.items().findIndex((item) => item.id === this.selectedItemId());
            const button = this._tabButtons()[index]?.nativeElement;
            const list = button?.parentElement;
            if (!button || !list || this.orientation() === 'vertical') return;
            const bounds = list.getBoundingClientRect();
            const tab = button.getBoundingClientRect();
            if (tab.left < bounds.left) list.scrollLeft += tab.left - bounds.left;
            else if (tab.right > bounds.right) list.scrollLeft += tab.right - bounds.right;
        });
    }

    protected isSelected(itemId: string): boolean {
        return itemId === this.currentSelectedItemId();
    }

    protected select(item: PuiTabSelectionItem): void {
        if (!item.disabled && !this.isSelected(item.id) && !this.route.navigate(item.id)) this.activate(item);
    }

    private activate(item: PuiTabSelectionItem): void {
        if (item.disabled || this.isSelected(item.id)) {
            return;
        }
        this.currentSelectedItemId.set(item.id);
        this.selectedItemChange.emit(item.id);
    }

    protected onKeydown(event: KeyboardEvent): void {
        const items = this.items();
        if (!items.length || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }

        const isVertical = this.orientation() === 'vertical';
        const rtl = !isVertical && this._tabButtons()[0]?.nativeElement.matches(':dir(rtl)');
        const nextKey = isVertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
        const prevKey = isVertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';

        if (event.key !== nextKey && event.key !== prevKey && event.key !== 'Home' && event.key !== 'End') {
            return;
        }

        const enabledIndices = items.map((item, idx) => (item.disabled ? -1 : idx)).filter((idx) => idx >= 0);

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
