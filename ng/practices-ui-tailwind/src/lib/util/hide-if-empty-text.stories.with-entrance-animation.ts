/* eslint-disable */

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { delay } from 'rxjs';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'component-with-entrace-animation',
    template: ` @if (showDelayed()) {
        <div
            class="bg-secondary rounded-surface-lg shadow-panel h3 flex min-h-52 min-w-52 items-center justify-center"
            animate.enter="pui-anim-pop-in"
            animate.leave="pui-anim-pop-out"
        >
            I am here
        </div>
    }`,
})
export class ComponentWithEntraceAnimation {
    show = input<boolean>(true);

    showDelayed = toSignal(toObservable(this.show).pipe(delay(10)));
}
