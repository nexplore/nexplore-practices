import { Directive, ElementRef, inject, input, model, signal } from '@angular/core';
export class SelectionCore<Item> {
    readonly anchor = signal(-1);
    select(items: readonly Item[], current: readonly Item[], index: number, extend: boolean, toggle: boolean) {
        if (index < 0 || index >= items.length) return current;
        const anchor = this.anchor();
        if (extend && anchor >= 0 && anchor < items.length) {
            const range = items.slice(Math.min(index, anchor), Math.max(index, anchor) + 1);
            return toggle ? [...new Set([...current, ...range])] : range;
        }
        this.anchor.set(index);
        const item = items[index];
        if (!toggle) return [item];
        return current.includes(item) ? current.filter((value) => value !== item) : [...current, item];
    }
}
@Directive({
    selector: '[puiRangeSelect]',
    exportAs: 'puiRangeSelect',
    host: { class: 'pui-range-select', '(click)': 'select($event)', '(keydown)': 'key($event)' },
})
export class PuiRangeSelectDirective<Item> {
    readonly items = input.required<readonly Item[]>({ alias: 'puiRangeSelect' });
    readonly selectedItems = model<readonly Item[]>([]);
    readonly core = new SelectionCore<Item>();
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    private rows() {
        return Array.from(this.host.querySelectorAll<HTMLElement>('.pui-range-item'));
    }
    select(event: MouseEvent | KeyboardEvent, offset = 0) {
        const target = event.target as HTMLElement;
        if (target.closest('input,select,textarea,button,a,[contenteditable]')) return;
        const rows = this.rows();
        const index = rows.findIndex((row) => row.contains(target));
        if (index < 0) return;
        const next = Math.max(0, Math.min(rows.length - 1, index + offset));
        this.selectedItems.update((values) =>
            this.core.select(this.items(), values, next, event.shiftKey, event.ctrlKey || event.metaKey),
        );
        rows[next].focus();
    }
    key(event: KeyboardEvent) {
        if ((event.target as Element).closest('input,textarea,select,[contenteditable]')) return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a')
            this.selectedItems.set([...this.items()]);
        else if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key))
            this.select(event, ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1);
        else if (event.key === ' ') this.select(event);
        else return;
        event.preventDefault();
    }
}
@Directive({
    selector: '[puiRangeItem]',
    host: { class: 'pui-range-item', tabindex: '0', '[attr.aria-selected]': 'parent.selectedItems().includes(item())' },
})
export class PuiRangeItemDirective<Item> {
    readonly parent = inject(PuiRangeSelectDirective);
    readonly item = input.required<Item>({ alias: 'puiRangeItem' });
}
