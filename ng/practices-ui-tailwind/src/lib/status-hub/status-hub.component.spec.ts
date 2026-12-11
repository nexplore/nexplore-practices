import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { StatusHubService } from '@nexplore/practices-ng-status';
import { provideTranslateService } from '@ngx-translate/core';
import { NEVER, of } from 'rxjs';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiStatusHubComponent } from './status-hub.component';

setupZonelessTestEnv();

function render(status$: unknown) {
    TestBed.configureTestingModule({
        providers: [
            provideZonelessChangeDetection(),
            provideTranslateService(),
            {
                provide: StatusHubService,
                useValue: {
                    status$,
                    busyAndBlocking$: of(false),
                    config: {},
                    getLatestStatusEventsWithConfig$: () => of([]),
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(PuiStatusHubComponent);
    fixture.detectChanges();
    return fixture;
}

describe('PuiStatusHubComponent', () => {
    it('renders before the aggregated status emitted (e.g. a second hub inside a page)', () => {
        const fixture = render(NEVER);
        expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('pui-icon[data-icon="spinner"]')).toBeNull();
    });

    it('shows nothing while idle', async () => {
        const fixture = render(of({ busy: false, numberOfBusyOperations: 0 }));
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('pui-icon[data-icon="spinner"]')).toBeNull();
        expect(fixture.nativeElement.querySelector('pui-toast')).toBeNull();
    });
});
