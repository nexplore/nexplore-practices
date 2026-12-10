import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

import { PuiContainerDirective } from '../common/container.directive';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-footer',
    templateUrl: './footer.component.html',
    imports: [PuiContainerDirective, TranslateModule],
    host: { class: 'pui-footer' },
})
export class PuiFooterComponent {
    /**
     * Sets the breakpoint for when the items should be aligned horizontally and not be wrapping anymore.
     */
    readonly flexBreakpoint = input<'md' | 'lg'>('md');
}
