import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationCore } from '../navigation-core/navigation-core';
import { PuiNavLinkDirective, PuiNavLabelComponent } from '../nav-link/nav-link';
import { injectLabel } from '../labels/labels';
@Component({
    selector: 'pui-menubar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, CdkMenuModule, PuiNavLinkDirective, PuiNavLabelComponent],
    host: { class: 'pui-menubar' },
    template: `
        @if (vertical()) {
            <div cdkMenu [attr.aria-label]="label('Practices.Blocks_nav')">
                <ng-container *ngTemplateOutlet="items; injector: 'outlet'; context: { $implicit: core().nodes() }" />
            </div>
        } @else {
            <div cdkMenuBar [attr.aria-label]="label('Practices.Blocks_nav')">
                <ng-container *ngTemplateOutlet="items; injector: 'outlet'; context: { $implicit: core().nodes() }" />
            </div>
        }
        <ng-template #items let-nodes>
            @for (node of nodes; track node.id) {
                @if (node.children?.length) {
                    <button type="button" cdkMenuItem [cdkMenuItemDisabled]="node.disabled" [cdkMenuTriggerFor]="popup">
                        {{ label(node.label) }}</button><ng-template #popup
                        ><div class="pui-menubar-popup" cdkMenu>
                            <ng-container
                                *ngTemplateOutlet="items; injector: 'outlet'; context: { $implicit: node.children }"
                            /></div
                    ></ng-template>
                } @else {
                    <a cdkMenuItem [cdkMenuItemDisabled]="node.disabled" [puiNavLink]="node" [core]="core()"
                        ><pui-nav-label
                    /></a>
                }
            }
        </ng-template>`,
})
export class PuiMenubarComponent {
    readonly core = input.required<NavigationCore>();
    readonly vertical = input(false);
    readonly label = injectLabel();
}
