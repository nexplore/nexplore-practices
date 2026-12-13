import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { it, expect } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiDialogViewportDirective } from '../sheet/dialog-viewport.directive';
import { swipeDistance } from '../gestures/gestures';
import { PuiBottomNavComponent } from '../bottom-nav/bottom-nav';
import { NavigationCore } from '../navigation-core/navigation-core';
setupZonelessTestEnv();

@Component({
    imports: [PuiDialogViewportDirective],
    template: `<dialog [puiDialogViewport]="open()"></dialog>`,
})
class DialogHost {
    readonly open = signal(true);
}

it('tracks the visible screen while open and releases viewport listeners on close', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    try {
        const fixture = TestBed.createComponent(DialogHost);
        fixture.detectChanges();
        const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
        const height = () => dialog.style.getPropertyValue('--pui-visible-height');
        expect(height()).toBe('800px');
        viewport.height = 310;
        viewport.dispatchEvent(new Event('resize'));
        expect(height()).toBe('310px');
        viewport.offsetTop = 45;
        viewport.dispatchEvent(new Event('scroll'));
        expect(dialog.style.getPropertyValue('--pui-visible-top')).toBe('45px');
        fixture.componentInstance.open.set(false);
        fixture.detectChanges();
        viewport.dispatchEvent(new Event('resize'));
        expect(height()).toBe('');
    } finally {
        if (original) Object.defineProperty(window, 'visualViewport', original);
        else Reflect.deleteProperty(window, 'visualViewport');
    }
});

@Component({
    imports: [PuiSheetComponent],
    template: `
        <pui-sheet side="auto">
            <h2 slot="title">{{ title }}</h2>
            <textarea></textarea>
            @for (action of actions; track action) {
                <button slot="actions">{{ action }}</button>
            }
        </pui-sheet>
    `,
})
class EditorHost {
    readonly title = 'Edit';
    readonly actions = ['Cancel', 'Save'];
}

it('projects the title and ordered actions outside the scrolling sheet body', () => {
    const fixture = TestBed.createComponent(EditorHost);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.pui-sheet-title h2')?.textContent).toBe('Edit');
    expect(root.querySelector('.pui-sheet-content textarea')).not.toBeNull();
    expect(root.querySelector('.pui-sheet-content button')).toBeNull();
    expect(Array.from(root.querySelectorAll('.pui-sheet-actions button'), (button) => button.textContent)).toEqual([
        'Cancel',
        'Save',
    ]);
});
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
