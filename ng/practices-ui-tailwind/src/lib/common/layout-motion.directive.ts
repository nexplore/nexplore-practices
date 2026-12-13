import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

@Directive({ selector: '[puiLayoutMotion]' })
export class PuiLayoutMotionDirective {
    private readonly host = inject(ElementRef<HTMLElement>).nativeElement;

    constructor() {
        const destroy = inject(DestroyRef);
        afterNextRender(() => {
            if (!window.matchMedia || !window.ResizeObserver || !Element.prototype.animate) return;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
            const running = new Map<HTMLElement, Animation>();
            const stop = () => {
                running.forEach((animation) => animation.cancel());
                running.clear();
            };
            let previous = this.positions();
            const changes = new MutationObserver(() => {
                const next = this.positions();
                stop();
                if (!reduced.matches) {
                    next.forEach(({ left, top }, child) => {
                        const start = previous.get(child);
                        if (!start || (start.left === left && start.top === top)) return;
                        const animation = child.animate(
                            [{ translate: `${start.left - left}px ${start.top - top}px` }, { translate: '0 0' }],
                            { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                        );
                        running.set(child, animation);
                        animation.onfinish = () => running.delete(child);
                    });
                }
                previous = next;
            });
            changes.observe(this.host, { childList: true });
            const resize = new ResizeObserver(() => (previous = this.positions()));
            resize.observe(this.host);
            reduced.addEventListener('change', stop);
            destroy.onDestroy(() => {
                stop();
                changes.disconnect();
                resize.disconnect();
                reduced.removeEventListener('change', stop);
            });
        });
    }

    private positions() {
        const result = new Map<HTMLElement, { left: number; top: number }>();
        if (this.host.childElementCount > 100) return result;
        for (const child of Array.from(this.host.children)) {
            if (child instanceof HTMLElement) result.set(child, { left: child.offsetLeft, top: child.offsetTop });
        }
        return result;
    }
}
