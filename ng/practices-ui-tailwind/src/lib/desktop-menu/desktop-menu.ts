import { CdkContextMenuTrigger, CdkMenuModule } from '@angular/cdk/menu';
import {
    ChangeDetectionStrategy,
    Component,
    contentChild,
    DestroyRef,
    Directive,
    ElementRef,
    inject,
    TemplateRef,
} from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
@Directive({
    selector: '[puiContextMenu]',
    hostDirectives: [
        {
            directive: CdkContextMenuTrigger,
            inputs: ['cdkContextMenuTriggerFor:puiContextMenu', 'cdkContextMenuTriggerData:puiContextMenuData'],
        },
    ],
    exportAs: 'puiContextMenu',
    host: {
        class: 'pui-context-menu',
        tabindex: '0',
        'aria-haspopup': 'menu',
        '(keydown)': 'key($event)',
        '(contextmenu)': 'anchor($event)',
    },
})
export class PuiContextMenuDirective {
    private readonly trigger = inject(CdkContextMenuTrigger);
    private readonly host = inject(ElementRef<HTMLElement>).nativeElement;
    private release?: () => void;
    constructor() {
        const subscription = this.trigger.closed.subscribe(() => {
            this.release?.();
            if (this.host.ownerDocument.activeElement?.closest('[role="menu"]'))
                this.host.focus({ preventScroll: true });
        });
        inject(DestroyRef).onDestroy(() => {
            subscription.unsubscribe();
            this.release?.();
        });
    }
    anchor(event: MouseEvent) {
        this.release?.();
        const host = this.host;
        const origin = host.getBoundingClientRect();
        const reposition = (scroll: Event) => {
            if (scroll.target instanceof Element && !scroll.target.contains(host)) return;
            if (!this.trigger.isOpen()) return;
            const rect = host.getBoundingClientRect();
            this.trigger.open({ x: event.clientX + rect.x - origin.x, y: event.clientY + rect.y - origin.y });
        };
        const observer =
            typeof IntersectionObserver === 'undefined'
                ? null
                : new IntersectionObserver(([entry]) => {
                      if (!entry.isIntersecting) this.trigger.close();
                  });
        observer?.observe(host);
        host.ownerDocument.addEventListener('scroll', reposition, true);
        this.release = () => {
            observer?.disconnect();
            host.ownerDocument.removeEventListener('scroll', reposition, true);
            this.release = undefined;
        };
    }
    open() {
        const rect = this.host.getBoundingClientRect();
        this.host.dispatchEvent(
            new MouseEvent('contextmenu', { clientX: rect.left, clientY: rect.bottom, cancelable: true })
        );
    }
    key(event: KeyboardEvent) {
        if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        event.preventDefault();
        event.stopPropagation();
        this.open();
    }
}
@Component({
    selector: 'pui-split-button',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenuModule, PuiIconComponent],
    host: { class: 'pui-split-button' },
    template: `<ng-content select="button" />
        <button type="button" [attr.aria-label]="label('Practices.Blocks_more')" [cdkMenuTriggerFor]="menu()">
            <pui-icon name="chevron-down" />
        </button>`,
})
export class PuiSplitButtonComponent {
    protected readonly menu = contentChild.required(TemplateRef);
    readonly label = injectLabel();
}
