import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, output, viewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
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
        TranslateModule,
        PuiIconComponent,
    ],
    host: { class: 'pui-calendar-flyout' },
})
export class PuiCalendarFlyoutComponent {
    readonly calendar = viewChild.required(PuiCalendarComponent);

    readonly cancelClick = output<void>();
}
