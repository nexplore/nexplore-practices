import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, output, viewChild } from '@angular/core';
import { PuiLabelPipe } from '../../labels/label.pipe';
import { PuiIconComponent } from '../../icons/icon.component';
import { PuiCalendarComponent } from './calendar.component';
import { PuiCalendarToolbarItemDirective } from './presentation/calendar-toolbar-item.directive';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-flyout',
    templateUrl: './calendar-flyout.component.html',
    imports: [
        PuiCalendarComponent,
        PuiCalendarToolbarItemDirective,
        A11yModule,
        PuiLabelPipe,
        PuiIconComponent,
    ],
    host: { class: 'pui-calendar-flyout' },
})
export class PuiCalendarFlyoutComponent {
    readonly calendar = viewChild.required(PuiCalendarComponent);

    readonly cancelClick = output<void>();
}
