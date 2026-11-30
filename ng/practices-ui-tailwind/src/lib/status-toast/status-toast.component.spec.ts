import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it, jest } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StatusEventExt } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiStatusToastComponent } from './status-toast.component';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

function createStatus(partial: Partial<StatusEventExt>): StatusEventExt {
    return { busy: false, autohide: false, dismiss: jest.fn(), ...partial };
}

function render(status: StatusEventExt | undefined) {
    TestBed.configureTestingModule({ providers: [provideTranslateService(), provideNoopAnimations()] });
    const fixture = TestBed.createComponent(PuiStatusToastComponent);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture;
}

describe('PuiStatusToastComponent', () => {
    it('renders the message of an error object and dismisses the status', () => {
        const status = createStatus({ error: new Error('Something failed') });
        const fixture = render(status);

        expect(fixture.nativeElement.textContent).toContain('Something failed');
        expect(fixture.nativeElement.querySelector('pui-expansion-panel')).not.toBeNull();

        let dismissed = 0;
        fixture.componentInstance.dismissed.subscribe(() => dismissed++);
        (
            fixture.nativeElement.querySelector(
                'button[aria-label="Practices.Labels_Toast_Close"]',
            ) as HTMLButtonElement
        ).click();

        expect(status.dismiss).toHaveBeenCalled();
        expect(dismissed).toBe(1);
    });

    it('renders string errors and success messages', () => {
        expect(render(createStatus({ error: 'Plain error' })).nativeElement.textContent).toContain('Plain error');

        TestBed.resetTestingModule();
        expect(render(createStatus({ success: 'Saved!' })).nativeElement.textContent).toContain('Saved!');
    });

    it('renders nothing without status', () => {
        expect(render(undefined).nativeElement.querySelector('pui-toast')).toBeNull();
    });
});
