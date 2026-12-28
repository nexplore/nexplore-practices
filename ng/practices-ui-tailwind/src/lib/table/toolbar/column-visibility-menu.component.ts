import { CdkMenu, CdkMenuItemCheckbox, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PuiIconComponent } from '../../icons/icon.component';
import { PuiLabelPipe } from '../../labels/label.pipe';
import { PuiButtonDirective } from '../../button/button.directive';
import { COLUMN_VISIBILITY } from '../core/features/column-visibility.feature';
import { PuiTableHost } from '../table-host';

/**
 * Menu to show and hide columns (`COLUMN_VISIBILITY`), listing the columns that are `hideable`. Place it in the
 * table's toolbar; the projected content replaces the button label. `[(puiColumnVisibility)]` binds the state.
 */
@Component({
    selector: 'pui-column-visibility-menu',
    template: `
        <button type="button" puiButton class="pui-column-visibility-menu__trigger" [cdkMenuTriggerFor]="menu">
            <span #label><ng-content /></span>
            @if (!label.textContent?.trim()) {
                {{ 'Practices.Labels_Table_Columns' | puiLabel }}
            }
            <pui-icon name="chevron-down" />
        </button>
        <ng-template #menu>
            <div class="pui-column-visibility-menu__menu" cdkMenu>
                @for (column of visibility.hideableColumns(); track column.id) {
                    <button
                        type="button"
                        cdkMenuItemCheckbox
                        class="pui-column-visibility-menu__item"
                        [cdkMenuItemChecked]="visibility.isVisible(column.id)"
                        (cdkMenuItemTriggered)="visibility.toggle(column.id)"
                    >
                        <pui-icon class="pui-column-visibility-menu__check" name="check" />
                        {{ column.def.label ?? column.id }}
                    </button>
                }
            </div>
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenu, CdkMenuItemCheckbox, CdkMenuTrigger, PuiButtonDirective, PuiLabelPipe, PuiIconComponent],
    host: { class: 'pui-column-visibility-menu' },
})
export class PuiColumnVisibilityMenuComponent {
    readonly visibility = inject(PuiTableHost).core.use(COLUMN_VISIBILITY);
}
