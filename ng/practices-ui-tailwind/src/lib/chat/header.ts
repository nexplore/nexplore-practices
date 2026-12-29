import { ChangeDetectionStrategy, Component, computed, inject, input, model, output } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiChatLayoutDirective, PuiChatPlacement } from './workspace';

/** The application decides which placements fit its page and owns navigation and focus restoration. */
@Component({
    selector: 'pui-chat-header',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-header', '[attr.data-layout]': 'mode()' },
    imports: [PuiIconComponent],
    template: `
        <ng-content select="[slot=leading]" />
        <ng-content />
        <ng-content select="[slot=actions]" />
        @for (target of destinations(); track $index) {
            @let title = label(target === 'sidebar' ? 'Practices.Chat_pin' : 'Practices.Chat_float');
            <button type="button" (click)="place.emit(target)" [title]="title" [attr.aria-label]="title">
                <pui-icon [name]="target === 'sidebar' ? 'panel-dock' : 'panel-float'" size="xs" /><span>{{
                    title
                }}</span>
            </button>
        }
        @if (mode() === 'flyout') {
            @let move = label(side() === 'end' ? 'Practices.Chat_left' : 'Practices.Chat_right');
            <button
                class="pui-chat-move"
                type="button"
                [title]="move"
                [attr.aria-label]="move"
                (click)="side.set(side() === 'end' ? 'start' : 'end')"
            >
                <pui-icon [name]="side() === 'end' ? 'arrow-left' : 'arrow-right'" size="xs" />
            </button>
        }
        @if (mode() === 'flyout' || mode() === 'sidebar') {
            <button
                type="button"
                (click)="expand.emit()"
                [attr.aria-label]="label('Practices.Chat_full')"
                [title]="label('Practices.Chat_full')"
            >
                <pui-icon name="expand" size="xs" />
            </button>
            <button
                type="button"
                (click)="minimize.emit()"
                [attr.aria-label]="label('Practices.Chat_minimize')"
                [title]="label('Practices.Chat_minimize')"
            >
                <pui-icon name="minus" size="xs" />
            </button>
        }
    `,
})
export class PuiChatHeaderComponent {
    private readonly layout = inject(PuiChatLayoutDirective);
    readonly placements = input<readonly PuiChatPlacement[]>(['flyout', 'sidebar']);
    readonly side = model<'start' | 'end'>('end');
    readonly place = output<PuiChatPlacement>();
    readonly expand = output<void>();
    readonly minimize = output<void>();
    protected readonly mode = this.layout.displayMode;
    // Reuse the same button on a placement change so keyboard focus stays on the control.
    protected readonly destinations = computed(() =>
        this.placements().filter((target) => this.mode() !== target && (target === 'flyout' || this.layout.canPin()))
    );
    protected readonly label = injectLabel();
}
