import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    ElementRef,
    input,
    output,
    signal,
    TemplateRef,
    viewChild,
    viewChildren,
} from '@angular/core';
import { injectLabel } from '../labels/labels';
@Component({
    selector: 'pui-virtual-list',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ScrollingModule, NgTemplateOutlet],
    host: { class: 'pui-virtual-list' },
    template: ` @if (section(); as title) {
            <header>{{ label(title) }}</header>
        }
        <cdk-virtual-scroll-viewport
            [itemSize]="height()"
            (scrolledIndexChange)="scrolled($event)"
            role="list"
            tabindex="0"
            [attr.aria-label]="label(titleKey())"
            (keydown)="navigate($event)"
        >
            <div
                #row
                *cdkVirtualFor="let item of items(); let index = index"
                role="listitem"
                [attr.aria-setsize]="items().length"
                [attr.aria-posinset]="index + 1"
                [style.height.px]="itemSize() === 'auto' ? null : height()"
                [attr.data-active]="index === active()"
            >
                <ng-container *ngTemplateOutlet="template(); context: { $implicit: item, index: index }" /></div
        ></cdk-virtual-scroll-viewport>`,
})
export class PuiVirtualListComponent<Item> {
    readonly items = input.required<readonly Item[]>();
    readonly itemSize = input<number | 'auto'>(48);
    readonly titleKey = input('Practices.Blocks_list');
    readonly group = input<(item: Item) => string>();
    readonly loadMore = output<void>();
    readonly activated = output<Item>();
    readonly active = signal(-1);
    readonly label = injectLabel();
    readonly template = contentChild.required(TemplateRef);
    private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
    private readonly rows = viewChildren('row', { read: ElementRef });
    private readonly measured = signal(48);
    private readonly first = signal(0);
    private requested = -1;
    readonly height = computed(() => {
        const size = this.itemSize();
        return size === 'auto' ? this.measured() : Math.max(size, 1);
    });
    readonly section = computed(() => {
        const item = this.items()[this.first()];
        return item === undefined ? undefined : this.group()?.(item);
    });
    constructor() {
        afterRenderEffect((cleanup) => {
            const row = this.rows()[0]?.nativeElement;
            if (!row || this.itemSize() !== 'auto' || typeof ResizeObserver === 'undefined') return;
            const observer = new ResizeObserver(() => {
                if (row.offsetHeight) this.measured.set(row.offsetHeight);
            });
            observer.observe(row);
            cleanup(() => observer.disconnect());
        });
    }
    scrolled(index: number) {
        this.first.set(index);
        const length = this.items().length;
        if (
            index + Math.ceil(this.viewport().getViewportSize() / this.height()) + 2 >= length &&
            this.requested !== length
        ) {
            this.requested = length;
            this.loadMore.emit();
        }
    }
    navigate(event: KeyboardEvent) {
        if (event.target !== event.currentTarget || !this.items().length) return;
        const last = this.items().length - 1;
        const index = this.active();
        if (event.key === 'Enter' && index >= 0 && index <= last) {
            this.activated.emit(this.items()[index]);
            return;
        }
        const keys: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: last };
        if (!(event.key in keys)) return;
        event.preventDefault();
        const next = Math.max(0, Math.min(last, keys[event.key]));
        this.active.set(next);
        this.viewport().scrollToIndex(next);
    }
}
