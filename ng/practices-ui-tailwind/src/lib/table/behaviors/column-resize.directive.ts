import {
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    ElementRef,
    inject,
    input,
    signal,
} from '@angular/core';
import { COLUMN_SIZING } from '../core/features/column-sizing.feature';
import { PuiTableHost } from '../table-host';

/** Pixels per arrow key press, Shift multiplies by 5 */
const KEYBOARD_STEP = 10;

/**
 * Makes the column of a header cell resizable (`COLUMN_SIZING`). The header cell renders a
 * `pui-column-resize-handle` while the directive is active: drag it with a pointer, use the arrow keys (Shift for
 * larger steps, Home/End for min/max) or double-click it to fit the content.
 */
@Directive({
    selector: '[puiColumnResize]',
    exportAs: 'puiColumnResize',
    host: { '[attr.data-resizing]': 'resizing() || null' },
})
export class PuiColumnResizeDirective {
    private readonly _host = inject(PuiTableHost);
    private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    readonly sizing = this._host.core.use(COLUMN_SIZING);

    /** Column id; empty or `null` disables resizing on this cell */
    readonly puiColumnResize = input<string | null | undefined>(undefined);

    readonly active = computed(() => !!this.puiColumnResize());
    readonly resizing = signal(false);
    /** Width set by resizing, `null` if the column was not resized */
    readonly width = computed(() => {
        const id = this.puiColumnResize();
        return id ? (this.sizing.size(id) ?? null) : null;
    });
    /** Current width: the resized width or the measured width */
    readonly currentWidth = computed(() => {
        const id = this.puiColumnResize();
        return id ? (this.width() ?? this._host.columnWidths()[id] ?? null) : null;
    });

    private _start: { x: number; width: number; rtl: boolean } | null = null;

    renderedWidth(): number {
        return Math.round(this._element.getBoundingClientRect().width);
    }

    setWidth(px: number) {
        const id = this.puiColumnResize();
        if (id) this.sizing.setSize(id, px);
    }

    startDrag(event: PointerEvent) {
        if (!this.active()) return;
        event.preventDefault();
        (event.target as Element).setPointerCapture?.(event.pointerId);
        const rtl = getComputedStyle(this._element).direction === 'rtl';
        this._start = { x: event.clientX, width: this.width() ?? this.renderedWidth(), rtl };
        this.resizing.set(true);
    }

    drag(event: PointerEvent) {
        if (!this._start) return;
        const delta = (event.clientX - this._start.x) * (this._start.rtl ? -1 : 1);
        this.setWidth(this._start.width + delta);
    }

    endDrag(event: PointerEvent) {
        if (!this._start) return;
        (event.target as Element).releasePointerCapture?.(event.pointerId);
        this._start = null;
        this.resizing.set(false);
    }

    keydown(event: KeyboardEvent) {
        const id = this.puiColumnResize();
        if (!id) return;
        const width = this.width() ?? this.renderedWidth();
        const step = event.shiftKey ? KEYBOARD_STEP * 5 : KEYBOARD_STEP;
        const rtl = getComputedStyle(this._element).direction === 'rtl';
        const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
        const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
        let next: number | null = null;
        if (event.key === grow) next = width + step;
        else if (event.key === shrink) next = width - step;
        else if (event.key === 'Home') next = this.sizing.minSize(id);
        else if (event.key === 'End' && this.sizing.maxSize(id) !== undefined) next = this.sizing.maxSize(id)!;
        else if (event.key === 'Enter') return this.autoFit();
        if (next === null) return;
        event.preventDefault();
        this.setWidth(next);
    }

    /** Sets the width to fit the widest content of the column's cells */
    autoFit() {
        const id = this.puiColumnResize();
        const root = this._host.element;
        if (!id) return;
        const cells = Array.from(root.querySelectorAll<HTMLElement>(`[data-column-id="${CSS.escape(id)}"]`));
        const widest = Math.max(
            0,
            ...cells.map((cell) => {
                const style = getComputedStyle(cell);
                const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
                const content = Array.from(cell.children)
                    .filter((child) => !child.matches('pui-column-resize-handle'))
                    .reduce((max, child) => Math.max(max, (child as HTMLElement).scrollWidth), 0);
                return Math.max(content + padding, cell.scrollWidth);
            }),
        );
        if (widest > 0) this.setWidth(Math.ceil(widest));
    }
}

/**
 * The drag handle of a resizable column (`role="separator"`, focusable). Rendered by the header cell when
 * `puiColumnResize` is active; usable on custom header markup inside a `[puiColumnResize]` element.
 */
@Component({
    selector: 'pui-column-resize-handle',
    template: '',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-column-resize-handle',
        role: 'separator',
        tabindex: '0',
        'aria-orientation': 'vertical',
        'data-pui-no-sort': '',
        '[attr.aria-label]': 'label()',
        '[attr.aria-valuenow]': 'resize.currentWidth()',
        '[attr.aria-valuemin]': 'resize.sizing.minSize(resize.puiColumnResize() ?? "")',
        '[attr.aria-valuemax]': 'resize.sizing.maxSize(resize.puiColumnResize() ?? "") ?? null',
        '[attr.data-state]': 'resize.resizing() ? "active" : null',
        '(pointerdown)': 'resize.startDrag($event)',
        '(pointermove)': 'resize.drag($event)',
        '(pointerup)': 'resize.endDrag($event)',
        '(pointercancel)': 'resize.endDrag($event)',
        '(keydown)': 'resize.keydown($event)',
        '(dblclick)': 'resize.autoFit()',
        '(click)': '$event.stopPropagation()',
    },
})
export class PuiColumnResizeHandleComponent {
    protected readonly resize = inject(PuiColumnResizeDirective);
    /** Accessible name, e.g. "Resize column Name" */
    readonly label = input<string>('');
}
