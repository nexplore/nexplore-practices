import { TestBed } from '@angular/core/testing';
import { InputModalityDetector } from '@angular/cdk/a11y';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { Subject } from 'rxjs';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiInteraction } from './adaptive-layout';

setupZonelessTestEnv();

it('chooses the edge from available space and keeps the opening interaction until dismissal', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    const media = new Map<string, EventTarget & { matches: boolean }>();
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: (query: string) => {
            const list = Object.assign(new EventTarget(), { matches: query === '(pointer: coarse)' });
            media.set(query, list);
            return list;
        },
    });
    function set(query: string, matches: boolean) {
        const list = media.get(query);
        if (!list) throw new Error(query);
        list.matches = matches;
        list.dispatchEvent(new Event('change'));
    }
    try {
        const modalityChanged = new Subject<PuiInteraction>();
        TestBed.configureTestingModule({
            providers: [{ provide: InputModalityDetector, useValue: { modalityChanged } }],
        });
        const fixture = TestBed.createComponent(PuiSheetComponent);
        const sheet = fixture.componentInstance;
        fixture.componentRef.setInput('side', 'auto');
        fixture.componentRef.setInput('snapPoints', ['50%', '90%']);
        fixture.detectChanges();
        expect(sheet.resolvedSide()).toBe('bottom');
        sheet.open.set(true);
        expect(sheet.interaction()).toBe('touch');
        modalityChanged.next('keyboard');
        expect(sheet.resolvedSide()).toBe('bottom');
        set('(width >= 56.25rem)', true);
        expect(sheet.resolvedSide()).toBe('end');
        expect(sheet.points()).toEqual([]);
        set('(width >= 56.25rem)', false);
        expect(sheet.points()).toEqual([50, 90]);
        sheet.open.set(false);
        expect(sheet.resolvedSide()).toBe('end');
        modalityChanged.next('mouse');
        fixture.componentRef.setInput('side', { compact: 'bottom', touch: 'start', wide: 'top' });
        expect(sheet.resolvedSide()).toBe('top');
        set('(width < 37.5rem)', true);
        expect(sheet.resolvedSide()).toBe('bottom');
        fixture.componentRef.setInput('side', 'start');
        expect(sheet.resolvedSide()).toBe('start');
    } finally {
        if (original) Object.defineProperty(window, 'matchMedia', original);
        else Reflect.deleteProperty(window, 'matchMedia');
    }
});
