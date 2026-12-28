import { ChangeDetectionStrategy, Component, Pipe, PipeTransform, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AbstractStatefulPipe } from './abstract-stateful.pipe';

type Source = Subject<string> | Promise<string> | string | null | undefined;

@Pipe({ name: 'testStateful', pure: false })
class TestStatefulPipe extends AbstractStatefulPipe<string, Source> implements PipeTransform {
    transformAsync(value: Source) {
        return value ?? null;
    }
}

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TestStatefulPipe],
    template: '{{ (value() | testStateful) ?? "empty" }}',
})
class TestHostComponent {
    readonly value = signal<Source>(undefined);
}

describe('AbstractStatefulPipe', () => {
    it('clears the rendered value while the next observable or promise is pending', async () => {
        const fixture = TestBed.createComponent(TestHostComponent);
        const stream = new Subject<string>();
        const render = (value: Source) => {
            fixture.componentInstance.value.set(value);
            fixture.detectChanges();
            return fixture.nativeElement.textContent;
        };
        expect(render('previous')).toBe('previous');
        expect(render(stream)).toBe('empty');
        stream.next('current');
        expect(render(stream)).toBe('current');
        const next = Promise.resolve('next');
        expect(render(next)).toBe('empty');
        expect(stream.observed).toBe(false);
        await next;
        expect(render(next)).toBe('next');
    });

    it('ignores previous emissions when the template input changes from an observable to a synchronous value', () => {
        const fixture = TestBed.createComponent(TestHostComponent);
        const previous = new Subject<string>();
        const render = (value: Source) => {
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
