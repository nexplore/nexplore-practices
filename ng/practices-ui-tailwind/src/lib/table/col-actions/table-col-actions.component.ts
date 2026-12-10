import { CdkMenuModule } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    input,
    TemplateRef,
    untracked,
    viewChild,
    ViewContainerRef,
} from '@angular/core';
import { PuiIconOptionsComponent } from '../../icons/icon-options.component';

@Component({
    selector: 'pui-table-col-actions',
    templateUrl: 'table-col-actions.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, PuiIconOptionsComponent, CdkMenuModule],
    host: {
        class: 'pui-table-col-actions',
    },
})
export class PuiTableColActionsComponent {
    readonly showOptionsMenu = input(false);

    private readonly _contentTemplate = viewChild.required<TemplateRef<unknown>>('contentTemplate');
    private readonly _hiddenContentSlot = viewChild('hiddenContentSlot', { read: ViewContainerRef });

    constructor() {
        effect(() => {
            const slot = this._hiddenContentSlot();
            if (slot) {
                untracked(() => this.renderHiddenContent());
            }
        });
    }

    /**
     * While the options menu is closed, the content is rendered in a hidden element,
     * so that the row action (`puiTableRowAction`) can be triggered by clicking the row.
     */
    renderHiddenContent() {
        const slot = this._hiddenContentSlot();
        if (slot) {
            slot.clear();
            slot.createEmbeddedView(this._contentTemplate());
        }
    }
}
