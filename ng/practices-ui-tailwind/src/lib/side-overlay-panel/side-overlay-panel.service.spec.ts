import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiSideOverlayPanelService } from './side-overlay-panel.service';

setupZonelessTestEnv();

@Component({
    standalone: true,
    template: '<p class="panel-content">Panel content</p>',
})
class PanelContentComponent {}

describe('PuiSideOverlayPanelService', () => {
    it('shows the title and content and disposes the overlay when closed', async () => {
        TestBed.configureTestingModule({
            imports: [],
            providers: [provideRouter([])],
        });
        const service = TestBed.inject(PuiSideOverlayPanelService);
        const appRef = TestBed.inject(ApplicationRef);

        const overlay = service.open({ title: 'Panel title', content: PanelContentComponent });
        expect(overlay.getConfig().minWidth).toBe('min(100vw, 500px)');
        appRef.tick();

        const panel = document.querySelector('pui-side-overlay-panel') as HTMLElement;
        expect(panel.querySelector('h2')?.textContent?.trim()).toBe('Panel title');
        expect(panel.querySelector('.panel-content')?.textContent).toBe('Panel content');
        expect(service.isOpen()).toBe(true);

        service.closeOpenPanel();
        appRef.tick();
        // closed is emitted once the leave animation is over
        await new Promise((resolve) => setTimeout(resolve, 350));
        appRef.tick();

        expect(service.isOpen()).toBe(false);
        expect(document.querySelector('pui-side-overlay-panel')).toBeNull();
    });
});
