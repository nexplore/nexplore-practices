import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiModalComponent } from './modal.component';
import { PuiModalService } from './modal.service';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

describe('PuiModalComponent', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('applies scroll layout classes and divider margins when enableContentScroll is toggled', async () => {
        @Component({
            imports: [PuiModalComponent],
            template: `<pui-modal
                [enableContentScroll]="enableContentScroll()"
                [hideCloseButton]="hideClose()"
                [hideDoubleDividerLine]="hideDouble()"
            >
                <h2 puiModalTitle>Title</h2>
                <div puiModalContent>Scrollable content</div>
                <button puiModalFooterAction type="button">OK</button>
            </pui-modal>`,
        })
        class HostComponent {
            readonly enableContentScroll = signal(false);
            readonly hideClose = signal(false);
            readonly hideDouble = signal(false);
        }

        TestBed.configureTestingModule({
            providers: [provideTranslateService(), PuiModalService],
        });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const modal = fixture.nativeElement.querySelector('pui-modal') as HTMLElement;
        const hrs = () => Array.from(modal.querySelectorAll('hr')) as HTMLElement[];

        expect(modal.classList).not.toContain('pui-modal-content-scroll');
        expect(modal.classList).not.toContain('flex');
        expect(hrs().length).toBe(2);
        expect(hrs()[0].classList).toContain('mb-6');
        expect(hrs()[1].classList).toContain('mt-6');

        fixture.componentInstance.enableContentScroll.set(true);
        await fixture.whenStable();

        expect(modal.classList).toContain('pui-modal-content-scroll');
        expect(modal.classList).toContain('flex');
        expect(modal.classList).toContain('flex-col');
        expect(hrs()[0].classList).not.toContain('mb-6');
        expect(hrs()[1].classList).not.toContain('mt-6');

        fixture.componentInstance.hideClose.set(true);
        fixture.componentInstance.hideDouble.set(true);
        await fixture.whenStable();

        expect(modal.querySelector('button[aria-label]')).toBeNull();
        expect(hrs().length).toBe(1);
    });
});
