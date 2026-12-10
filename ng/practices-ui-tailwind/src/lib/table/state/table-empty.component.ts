import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Composable empty-state block for a table cell (`<tr puiTableRow><td puiTableCell colspan="100"><pui-table-empty /></td></tr>`).
 *
 * Projects custom content if provided; otherwise renders `message` or the default translated
 * `Practices.Labels_Table_NoEntries` label.
 */
@Component({
    selector: 'pui-table-empty',
    template: `
        <span #content><ng-content /></span>
        @if (content.children.length === 0 && !content.textContent?.trim()) {
            <i>{{ message() ?? ('Practices.Labels_Table_NoEntries' | translate) }}</i>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe],
    host: {
        class: 'block p-3 text-center',
    },
})
export class PuiTableEmptyComponent {
    readonly message = input<string | undefined>(undefined);
}
