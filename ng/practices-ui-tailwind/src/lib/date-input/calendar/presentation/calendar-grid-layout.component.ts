import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiCalendarToolbarComponent } from './calendar-toolbar.component';

@Component({
    selector: 'pui-calendar-grid-layout',
    imports: [PuiCalendarToolbarComponent],
    templateUrl: './calendar-grid-layout.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    styles: [
        `
            :host {
                grid-template-columns: 10rem auto 1fr auto;
                grid-template-rows: auto 1fr;
            }
            @media (width < 600px) {
                :host {
                    grid-template-columns: 12rem 1fr auto;
                }
            }
        `,
    ],
    host: {
        class: 'grid gap-2 px-4 flex-1',
    },
})
export class PuiCalendarGridLayoutComponent {}
