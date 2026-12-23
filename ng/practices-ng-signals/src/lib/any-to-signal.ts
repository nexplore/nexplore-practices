import type { Signal } from '@angular/core';
import { assertInInjectionContext, computed, isSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { isObservable } from 'rxjs';
import type { SignalOrObservable } from './types';

/**
 * Converts any signal or observable to a signal.
 *
 * @param source A signal, observable or static value
 * @param options Options for the conversion
 */
export function anyToSignal<T, TDefault = undefined>(
    source: SignalOrObservable<T>,
    options?: { defaultValue?: TDefault }
): Signal<T | TDefault> {
    assertInInjectionContext(anyToSignal);
    return isSignal(source)
        ? source
        : isObservable(source)
          ? toSignal<T | TDefault, TDefault>(source, { initialValue: options?.defaultValue as TDefault })
          : computed(() => source);
}
