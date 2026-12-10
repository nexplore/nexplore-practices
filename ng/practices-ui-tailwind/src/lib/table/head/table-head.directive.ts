import { booleanAttribute, computed, Directive, ElementRef, inject, input, Signal, signal } from '@angular/core';
import { PuiTableDirective } from '../table.directive';
import { CssGridSize } from '../table.types';

export type PuiTableAriaSort = 'ascending' | 'descending' | 'none' | null;

/**
 * Header cell (`<th>`) of a composable `puiTable`.
 *
 * When a `pui-table-sort` is placed inside it, `aria-sort` is synchronized automatically.
 * Supports `size` for CSS grid track sizing (`useGridLayout`) or `width` in standard table layout.
 */
@Directive({
    selector: 'th[puiTableHead]',
    host: {
        class: 'group align-middle font-medium leading-tight',
        role: 'columnheader',
        '[class.border-b]': '!isGridLayout()',
        '[class.p-3]': '!noPadding()',
        '[class.text-left]': "align() === 'left'",
        '[class.text-center]': "align() === 'center'",
        '[class.text-right]': "align() === 'right'",
        '[attr.aria-sort]': 'ariaSort()',
        '[style.width]': 'widthStyle()',
    },
})
export class PuiTableHeadDirective {
    private readonly _table = inject(PuiTableDirective, { optional: true });
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _sortStateSignal = signal<Signal<PuiTableAriaSort> | null>(null);

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    /**
     * Track size in CSS grid layout (`useGridLayout`), e.g. `'auto'`, `'1fr'`, `'8rem'`, `'minmax(8rem, 1fr)'`.
     * In standard table layout it is applied as `style.width`.
     */
    readonly size = input<CssGridSize | undefined>(undefined);

    readonly isGridLayout = computed(() => !!this._table?.useGridLayout());

    readonly widthStyle = computed(() => (this.isGridLayout() ? null : (this.size() ?? null)));

    readonly ariaSort = computed<PuiTableAriaSort>(() => this._sortStateSignal()?.() ?? null);

    /** Track size used by `PuiTableDirective` when `useGridLayout` is enabled. */
    readonly gridSize = computed<string>(() => this.size() ?? this._deriveFallbackGridSize());

    /** @internal Called by `pui-table-sort` to reflect its sort state as `aria-sort` on the `<th>`. */
    registerSortState(ariaSort: Signal<PuiTableAriaSort> | null) {
        this._sortStateSignal.set(ariaSort);
    }

    private _deriveFallbackGridSize(): string {
        const classList = this._elementRef.nativeElement.classList;

        if (classList.contains('w-full')) {
            return '1fr';
        }

        const widthClass = Array.from(classList).find((c) => c.startsWith('w-'));
        if (widthClass?.includes('/')) {
            const [dividend, divisor] = widthClass.slice(2).split('/');
            const percentage = Math.floor((+dividend / +divisor) * 100);
            if (!isNaN(percentage)) {
                return `minmax(${percentage}%, 100%)`;
            }
        }

        if (widthClass) {
            return 'minmax(min-content, max-content)';
        }

        return 'auto';
    }
}
