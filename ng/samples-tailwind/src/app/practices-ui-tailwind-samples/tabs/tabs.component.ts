import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiIconComponent, PuiTabsComponent } from '@nexplore/practices-ui-tailwind';
import { features } from '../../guide/features';

@Component({
    selector: 'app-tabs',
    templateUrl: './tabs.component.html',
    imports: [PuiIconComponent, PuiTabsComponent, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {
    readonly items = [
        { id: 'forms', label: 'Forms', group: 'Form controls' },
        { id: 'data', label: 'Data', group: 'Data' },
        { id: 'feedback', label: 'Feedback', group: 'Feedback & notifications' },
    ].map((item) => ({
        ...item,
        tabId: `tab-${item.id}`,
        controls: `panel-${item.id}`,
        links: features.filter((feature) => feature.group === item.group && feature.route),
    }));
    readonly selected = signal(this.items[0].id);
}
