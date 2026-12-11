import { booleanAttribute, DestroyRef, Directive, effect, inject, input } from '@angular/core';
import { FormRoot } from '@angular/forms/signals';
import { PuiCanDeactivate, PuiDirtyGuardService } from '@nexplore/practices-ng-dirty-guard';

/**
 * Adds the dirty guard to a Signal Forms form: with `enableDirtyFormNavigationGuard`, navigating away from a dirty form
 * asks the user to discard the changes first.
 *
 * Place it next to Angular's `formRoot`, which handles the submit:
 *
 * ```html
 * <form [formRoot]="form" puiForm [enableDirtyFormNavigationGuard]="true">...</form>
 * ```
 */
@Directive({
    selector: 'form[formRoot][puiForm]',
})
export class PuiFormDirective implements PuiCanDeactivate {
    private readonly _formRoot = inject(FormRoot, { self: true });

    /** When `true`, navigating away from the page while the form is dirty triggers the dirty guard. */
    readonly enableDirtyFormNavigationGuard = input(false, { transform: booleanAttribute });

    constructor() {
        const dirtyGuardService = inject(PuiDirtyGuardService, { optional: true });

        effect(() => {
            if (this.enableDirtyFormNavigationGuard()) {
                dirtyGuardService?.activateComponent(this);
            } else {
                dirtyGuardService?.deactivateComponent(this);
            }
        });

        inject(DestroyRef).onDestroy(() => dirtyGuardService?.deactivateComponent(this));
    }

    /** Whether the form is dirty. */
    isDirty(): boolean {
        return this._formRoot.fieldTree()().dirty();
    }

    /** @internal Implements `PuiCanDeactivate`: the user may leave without asking while the form is pristine. */
    canDeactivate(): boolean {
        return !this.isDirty();
    }
}
