import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from '@jest/globals';
import { TranslateModule } from '@ngx-translate/core';
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { PuiSideOverlayPanelService } from './side-overlay-panel.service';

setupZoneTestEnv();

@Component({
    standalone: true,
    template: '<p class="panel-content">Panel content</p>',
})
class PanelContentComponent {}

describe('PuiSideOverlayPanelService', () => {
    it('shows the title and content and disposes the overlay when closed', async () => {
        TestBed.configureTestingModule({
            imports: [TranslateModule.forRoot()],
            providers: [provideNoopAnimations(), provideRouter([])],
        });
        const service = TestBed.inject(PuiSideOverlayPanelService);
        const appRef = TestBed.inject(ApplicationRef);

        service.open({ title: 'Panel title', content: PanelContentComponent });
        appRef.tick();

        const panel = document.querySelector('pui-side-overlay-panel') as HTMLElement;
        expect(panel.querySelector('h2')?.textContent).toBe('Panel title');
        expect(panel.querySelector('.panel-content')?.textContent).toBe('Panel content');
        expect(service.isOpen).toBe(true);

        service.closeOpenPanel();
        appRef.tick();
        await new Promise((resolve) => setTimeout(resolve, 10));
        appRef.tick();

        expect(service.isOpen).toBe(false);
        expect(document.querySelector('pui-side-overlay-panel')).toBeNull();
    });
});
