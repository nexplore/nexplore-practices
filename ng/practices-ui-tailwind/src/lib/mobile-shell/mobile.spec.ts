import { TestBed } from '@angular/core/testing';
import { it, expect } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiSheetComponent } from '../sheet/sheet';
import { swipeDistance } from '../gestures/gestures';
import { PuiBottomNavComponent } from '../bottom-nav/bottom-nav';
import { NavigationCore } from '../navigation-core/navigation-core';
setupZonelessTestEnv();
it('normalizes sheet stops and clamps keyboard resizing', () => {
    const fixture = TestBed.createComponent(PuiSheetComponent);
    fixture.componentRef.setInput('side', 'bottom');
    fixture.componentRef.setInput('snapPoints', ['90%', '0%', '40%', '90%']);
    const sheet = fixture.componentInstance;
    expect(sheet.points()).toEqual([40, 90]);
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown']) sheet.resize(new KeyboardEvent('keydown', { key }));
    expect(sheet.index()).toBe(0);
});
it('snaps from the initial height and ignores a cancelled drag', () => {
    const fixture = TestBed.createComponent(PuiSheetComponent);
    fixture.componentRef.setInput('side', 'bottom');
    fixture.componentRef.setInput('snapPoints', ['40%', '90%']);
    fixture.detectChanges();
    const sheet = fixture.componentInstance;
    const panel = fixture.nativeElement.querySelector('dialog');
    panel.getBoundingClientRect = () => ({ height: 400 });
    const pointer = (clientY: number) =>
        ({
            button: 0,
            pointerId: 1,
            clientY,
            currentTarget: { setPointerCapture: () => undefined },
        }) as unknown as PointerEvent;
    sheet.drag(pointer(600));
    sheet.move(pointer(250));
    fixture.detectChanges();
    expect(panel.style.height).toBe('75dvh');
    sheet.cancelDrag(pointer(250));
    sheet.snap(pointer(250));
    expect(sheet.index()).toBe(0);
    sheet.drag(pointer(600));
    sheet.move(pointer(250));
    panel.getBoundingClientRect = () => ({ height: 750 });
    sheet.snap(pointer(250));
    expect(sheet.index()).toBe(1);
});
it('does not hijack vertical swipes', () => {
    const point = (clientX: number, clientY: number) => ({ clientX, clientY }) as PointerEvent;
    expect(swipeDistance(point(0, 0), point(80, 90))).toBe(0);
    expect(swipeDistance(point(100, 0), point(20, 10))).toBe(-80);
});
it('excludes hidden destinations before overflow', () => {
    const fixture = TestBed.createComponent(PuiBottomNavComponent);
    fixture.componentRef.setInput(
        'core',
        new NavigationCore(
            Array.from({ length: 7 }, (_, index) => ({ id: String(index), hidden: index === 0, label: 'item' })),
        ),
    );
    expect(fixture.componentInstance.primary()).toHaveLength(4);
    expect(fixture.componentInstance.overflow().map((item) => item.id)).toEqual(['5', '6']);
});
