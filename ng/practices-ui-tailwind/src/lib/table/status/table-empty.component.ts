import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiLabelPipe } from '../../labels/label.pipe';

/**
 * Empty state of a table, shown by the layouts when there are no rows. Project it into `pui-table` /
 * `pui-grid-table` to replace the default; without content it shows `message` or the translated
 * `Practices.Labels_Table_NoEntries` label.
 */
@Component({
    selector: 'pui-table-empty',
    template: `
        <span #content><ng-content /></span>
        @if (content.children.length === 0 && !content.textContent?.trim()) {
            <i>{{ message() ?? ('Practices.Labels_Table_NoEntries' | puiLabel) }}</i>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiLabelPipe],
    host: {
        class: 'pui-table-empty',
    },
})
export class PuiTableEmptyComponent {
    readonly message = input<string | undefined>(undefined);
}
