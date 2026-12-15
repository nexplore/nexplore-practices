import { ChangeDetectionStrategy, Component, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiIconComponent } from '../icons/icon.component';
export interface ToastOptions {
    duration?: number;
    group?: string;
    action?: { label: string; run: () => void };
}
export interface PuiNotification extends ToastOptions {
    id: number;
    message: string;
    read: boolean;
}
@Injectable({ providedIn: 'root' })
export class PuiToastService {
    private sequence = 0;
    readonly inbox = signal<PuiNotification[]>([]);
    readonly stack = signal<PuiNotification[]>([]);
    private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
    constructor() {
        inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
    }
    show(message: string, options: ToastOptions = {}) {
        const toast = { ...options, id: ++this.sequence, message, read: false };
        this.inbox.update((items) => [toast, ...items]);
        this.stack.update((items) => [...items, toast]);
        this.resume(toast);
        return toast.id;
    }
    pause(id: number) {
        clearTimeout(this.timers.get(id));
        this.timers.delete(id);
    }
    resume(toast: PuiNotification) {
        this.pause(toast.id);
        const duration = toast.duration ?? 5000;
        if (duration > 0)
            this.timers.set(
                toast.id,
                setTimeout(() => this.dismiss(toast.id), duration)
            );
    }
    dismiss(id: number) {
        this.pause(id);
        this.stack.update((items) => items.filter((item) => item.id !== id));
    }
    act(toast: PuiNotification) {
        this.dismiss(toast.id);
        this.inbox.update((items) => items.filter((item) => item.id !== toast.id));
        toast.action?.run();
    }
}
@Component({
    selector: 'pui-toaster',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-toaster', 'aria-live': 'polite' },
    template: `@for (item of service.stack(); track item.id) {
        <section
            (mouseenter)="service.pause(item.id)"
            (mouseleave)="resume($event, item)"
            (focusin)="service.pause(item.id)"
            (focusout)="resume($event, item)"
        >
            {{ label(item.message) }}
            @if (item.action; as action) {
                <button type="button" (click)="service.act(item)">{{ label(action.label) }}</button>
            }
            <button
                type="button"
                [attr.aria-label]="label('Practices.Blocks_close')"
                (click)="service.dismiss(item.id)"
            >
                <pui-icon name="close" />
            </button>
        </section>
    }`,
})
export class PuiToasterComponent {
    readonly service = inject(PuiToastService);
    readonly label = injectLabel();
    resume(event: Event, item: PuiNotification) {
        const host = event.currentTarget as HTMLElement;
        queueMicrotask(() => {
            if (host.isConnected && !host.matches(':hover,:focus-within')) this.service.resume(item);
        });
    }
}
