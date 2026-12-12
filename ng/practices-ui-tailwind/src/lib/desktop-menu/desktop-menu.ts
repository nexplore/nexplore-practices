import { CdkContextMenuTrigger, CdkMenuModule } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, Directive, inject, input } from '@angular/core';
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
    host: { class: 'pui-context-menu', tabindex: '0', '(keydown)': 'key($event)' },
})
export class PuiContextMenuDirective {
    private readonly trigger = inject(CdkContextMenuTrigger);
    key(event: KeyboardEvent) {
        if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        event.preventDefault();
        event.stopPropagation();
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        this.trigger.open({ x: rect.left, y: rect.bottom });
    }
}
export interface ToolbarAction {
    label: string;
    disabled?: boolean;
    run: () => void;
}
@Component({
    selector: 'pui-split-button',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenuModule, PuiIconComponent],
    host: { class: 'pui-split-button' },
    template: `<button type="button" [disabled]="primary().disabled" (click)="primary().run()">
            {{ label(primary().label) }}</button
        ><button
            type="button"
            [disabled]="!options().length"
            [attr.aria-label]="label('Practices.Blocks_more')"
            [cdkMenuTriggerFor]="actions"
        >
            <pui-icon name="chevron-down" />
        </button>
        <ng-template #actions
            ><div class="pui-split-menu" cdkMenu>
                @for (option of options(); track option) {
                    <button
                        type="button"
                        cdkMenuItem
                        [cdkMenuItemDisabled]="!!option.disabled"
                        (cdkMenuItemTriggered)="option.run()"
                    >
                        {{ label(option.label) }}
                    </button>
                }
            </div></ng-template
        >`,
})
export class PuiSplitButtonComponent {
    readonly primary = input.required<ToolbarAction>();
    readonly options = input.required<readonly ToolbarAction[]>();
    readonly label = injectLabel();
}
