import { Component, inject } from '@angular/core';
import { PuiButtonDirective, PuiSideOverlayPanelService } from '@nexplore/practices-ui-tailwind';
import { AppSideOverlayPanelComponent } from './side-overlay-panel.component';

@Component({
    standalone: true,
    selector: 'app-side-panel',
    templateUrl: './side-panel.component.html',
    imports: [PuiButtonDirective],
})
export class SidePanelExampleComponent {
    private readonly _sideOverlayPanelService = inject(PuiSideOverlayPanelService);

    protected openSideOverlayPanel(): void {
        // TODO FUTURE IMPROVEMENT: remove service and use template.
        this._sideOverlayPanelService.open({
            title: 'The secret drawer',
            content: AppSideOverlayPanelComponent,
        });
    }
}
