import { CdkContextMenuTrigger, CdkMenuModule } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, contentChild, Directive, inject, TemplateRef } from '@angular/core';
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
@Component({
    selector: 'pui-split-button',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenuModule, PuiIconComponent],
    host: { class: 'pui-split-button' },
    template: `<ng-content select="button" />
        <button
            type="button"
            [attr.aria-label]="label('Practices.Blocks_more')"
            [cdkMenuTriggerFor]="menu()"
        >
            <pui-icon name="chevron-down" />
        </button>`,
})
export class PuiSplitButtonComponent {
    protected readonly menu = contentChild.required(TemplateRef);
    readonly label = injectLabel();
}
