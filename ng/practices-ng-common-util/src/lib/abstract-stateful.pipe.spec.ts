import { Component, Pipe, PipeTransform, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AbstractStatefulPipe } from './abstract-stateful.pipe';

@Pipe({ name: 'testStateful', pure: false })
class TestStatefulPipe
    extends AbstractStatefulPipe<string, Subject<string> | string | null | undefined>
    implements PipeTransform
{
    transformAsync(value: Subject<string> | string | null | undefined) {
        return value ?? null;
    }
}

@Component({
    imports: [TestStatefulPipe],
    template: '{{ (value() | testStateful) ?? "empty" }}',
})
class TestHostComponent {
    readonly value = signal<Subject<string> | string | null | undefined>(undefined);
}

describe('AbstractStatefulPipe', () => {
    it('ignores previous emissions when the template input changes from an observable to a synchronous value', () => {
        const fixture = TestBed.createComponent(TestHostComponent);
        const previous = new Subject<string>();
        const render = (value: Subject<string> | string | null | undefined) => {
            fixture.componentInstance.value.set(value);
            fixture.detectChanges();
            return fixture.nativeElement.textContent;
        };

        expect(render(undefined)).toBe('empty');
        render(previous);
        previous.next('first');
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toBe('first');
        expect(render('')).toBe('');
        previous.next('stale');
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toBe('');
        expect(render(null)).toBe('empty');
    });
});
