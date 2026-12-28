import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    input,
    signal,
} from '@angular/core';
import { injectLabel } from '../labels/labels';
@Directive({ selector: '[puiScrollSpy]', exportAs: 'puiScrollSpy', host: { class: 'pui-scroll-spy' } })
export class PuiScrollSpyDirective {
    readonly active = signal('');
    readonly headings = signal<HTMLElement[]>([]);
    private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
    constructor() {
        afterRenderEffect((cleanup) => {
            const update = () =>
                this.headings.set(Array.from(this.host.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]')));
            update();
            const observer = new MutationObserver(update);
            observer.observe(this.host, { childList: true, subtree: true });
            cleanup(() => observer.disconnect());
        });
        afterRenderEffect((cleanup) => {
            const headings = this.headings();
            if (typeof IntersectionObserver === 'undefined') return;
            const visible = new Set<Element>();
            const observer = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        if (entry.isIntersecting) visible.add(entry.target);
                        else visible.delete(entry.target);
                    }
                    const first = headings.find((item) => visible.has(item));
                    if (first) this.active.set(first.id);
                },
                { rootMargin: '0% 0% -40% 0%' }
            );
            headings.forEach((item) => observer.observe(item));
            cleanup(() => observer.disconnect());
        });
    }
}
@Component({
    selector: 'pui-toc',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-toc' },
    template: `<nav [attr.aria-label]="label('Practices.Blocks_toc')">
        <details open>
            <summary>{{ label('Practices.Blocks_toc') }}</summary>
            @for (item of spy().headings(); track item.id) {
                <a
                    [style.padding-inline-start.em]="+item.tagName.slice(1) - 2"
                    [attr.aria-current]="spy().active() === item.id ? 'location' : null"
                    [href]="sectionHref(item)"
                    >{{ item.textContent }}</a
                >
            }
        </details>
    </nav>`,
})
export class PuiTocComponent {
    readonly spy = input.required<PuiScrollSpyDirective>();
    readonly label = injectLabel();

    protected sectionHref(item: HTMLElement): string {
        const page = item.ownerDocument.URL.split('#')[0];
        return `${page}#${encodeURIComponent(item.id)}`;
    }
}
