import { Injectable, Injector, OnDestroy, Optional, runInInjectionContext, SkipSelf } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    ActivatedRouteSnapshot,
    GuardsCheckStart,
    NavigationEnd,
    Route,
    Router,
    RouterStateSnapshot,
} from '@angular/router';
import { firstValueFromMaybeAsync } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { filter, map, merge, Observable, startWith, take } from 'rxjs';
// eslint-disable-next-line import-x/no-cycle -- the dirty guard service and its helpers only call each other at runtime (inject() and method calls).
import { createPuiDirtyGuard, evaluateDirtyGuardCanDeactivate } from '../dirty-guard-util-internal';
import { PuiDirtyGuardHandler } from '../types';
import { PuiGlobalRouteGuardService } from './global-route-guard.service';
import { DirtyGuardComponentState, DirtyGuardSupportedComponent } from './types-internal';

/**
 * This service is bound to the instance of the `puiGlobalDirtyGuard` directive.
 */
@Injectable({
    providedIn: null,
})
export class PuiDirtyGuardService implements OnDestroy {
    // track registered guards across outlet service instances to avoid duplicate route guards.
    private static readonly _registeredDirtyGuards = new WeakSet<object>();

    // share component ownership across instances so each guard uses the owning outlet's handler.
    private static readonly _componentOwners = new WeakMap<object, PuiDirtyGuardService>();

    private _activeComponentInstanceStates = new Array<DirtyGuardComponentState>();
    private _disabled = false;
    private _configuredDirtyGuardHandler = createPuiDirtyGuard();

    protected dirtyGuardHandler: ReturnType<typeof createPuiDirtyGuard> = (component, ...args) => {
        // always reuse the existing handler if one exists
        const owner = PuiDirtyGuardService._componentOwners.get(component) ?? this;
        return owner.disabled ? true : owner._configuredDirtyGuardHandler(component, ...args);
    };

    public get disabled() {
        return this.globalRouteGuardService.disabled || this._disabled;
    }

    public set disabled(value: boolean) {
        this._disabled = value;

        if (!this.parent) {
            this.globalRouteGuardService.disabled = value;
        }
    }

    constructor(
        private _router: Router,
        private globalRouteGuardService: PuiGlobalRouteGuardService,
        private injector: Injector,
        @SkipSelf() @Optional() private parent: PuiDirtyGuardService
    ) {
        this._ensureGlobalGuards();

        this.globalRouteGuardService.requestUnsavedChangesDialog$.pipe(takeUntilDestroyed()).subscribe((handler) => {
            trace('PuiDirtyGuardService', 'requestUnsavedChangesDialog$', handler);
            this._triggerUnsavedChangesHandlerForAnyRoute(handler);
        });
    }

    protected beforeUnloadHandler = (ev: BeforeUnloadEvent) => {
        if (this.disabled) {
            return;
        }

        for (const state of this._activeComponentInstanceStates) {
            if (state) {
                const dirty = state.dirty;

                if (
                    dirty ||
                    false ===
                        runInInjectionContext(this.injector, () =>
                            evaluateDirtyGuardCanDeactivate(state.component, null, (state) => !state.dirty)
                        )
                ) {
                    trace('PuiDirtyGuardService', 'beforeUnloadHandler', 'cancelling browser navigation');
                    ev.returnValue = '';
                    ev.preventDefault();
                    return;
                }
            }
        }

        trace('PuiDirtyGuardService', 'beforeUnloadHandler', 'allowing browser navigation');
    };

    public activateComponent(component: DirtyGuardSupportedComponent | unknown) {
        if (!component || typeof component !== 'object') {
            return;
        }

        PuiDirtyGuardService._componentOwners.set(component, this);
        if ('canDeactivate' in component || 'formState$' in component) {
            const state: DirtyGuardComponentState = { component: component as DirtyGuardSupportedComponent };

            if ('formState$' in component && component.formState$ instanceof Observable) {
                state.subscription = component.formState$.subscribe((s) => {
                    state.dirty = s.dirty;
                });
            }

            this._activeComponentInstanceStates.push(state);
        }
    }

    public deactivateComponent(component: unknown) {
        if (component && typeof component === 'object') {
            PuiDirtyGuardService._componentOwners.delete(component);
        }

        const i = this._activeComponentInstanceStates.findIndex((s) => s.component === component);
        if (i !== -1) {
            const state = this._activeComponentInstanceStates[i];
            state.subscription?.unsubscribe();
            this._activeComponentInstanceStates.splice(i, 1);
        }
    }

    public ngOnDestroy(): void {
        window.removeEventListener('beforeunload', this.beforeUnloadHandler);
    }

    public setDirtyGuardHandler(value: PuiDirtyGuardHandler | null) {
        this._configuredDirtyGuardHandler = createPuiDirtyGuard(value);
    }

    /** This will help ensure that routes are automatically protected.
     *
     * - A PuiDirtyGuard is applied to every route.
     * - Handles `window.onbeforeunload`
     *
     * To use this feature, your components need to implement one of these interfaces: `IHasDirtyFormState` or `CanDeactivate`
     **/
    private _ensureGlobalGuards() {
        // Example: A = previous page, B = lazy parent with this outlet, C = B's form page.
        merge(
            // Normal A -> B/C: register C so leaving C later checks its unsaved changes.
            this._router.events.pipe(
                filter((e) => e instanceof GuardsCheckStart),
                map((e) => e.state)
            ),
            // Lazy B may create this service after GuardsCheckStart for C has already fired.
            // Catch up on C at the first NavigationEnd. Blocking initial navigation needs this too.
            this._router.events.pipe(
                filter((e) => e instanceof NavigationEnd),
                take(1),
                map(() => this._router.routerState.snapshot)
            )
        )
            .pipe(
                // If B/C was already open when this service started, register C immediately.
                startWith(this._router.routerState.snapshot),
                takeUntilDestroyed()
            )
            .subscribe((state) => {
                let lastChild: ActivatedRouteSnapshot = state.root;
                while (lastChild && lastChild.firstChild) {
                    lastChild = lastChild.firstChild;
                }

                if (lastChild && lastChild.routeConfig) {
                    this._ensureCanDeactivateGuards(lastChild.routeConfig);
                }
            });

        window.addEventListener('beforeunload', this.beforeUnloadHandler);
    }

    private _ensureCanDeactivateGuards(routeConfig: Route) {
        if (!routeConfig.canDeactivate) {
            routeConfig.canDeactivate = [];
        }

        const canDeactivateGuards = routeConfig.canDeactivate;

        if (!this.disabled) {
            // share one automatic dirty guard across all outlets observing this route.
            // Deprecated string tokens (Angular 22.3 types) can never be one of the registered guards
            if (
                !canDeactivateGuards.some(
                    (guard) => typeof guard !== 'string' && PuiDirtyGuardService._registeredDirtyGuards.has(guard)
                )
            ) {
                trace('PuiDirtyGuardService', 'ensureCanDeactivateGuards', 'registering guard', {
                    routeConfig,
                    canDeactivateGuards,
                });
                this._registerGuard(canDeactivateGuards);
            }
        } else {
            // If not enabled, remove the dirty guard
            this._removeGuards();
        }
    }

    private _removeGuardsHandler = () => {};

    private _removeGuards() {
        this._removeGuardsHandler();
        this._removeGuardsHandler = () => {};
    }

    private _registerGuard(canDeactivateGuards: NonNullable<Route['canDeactivate']>) {
        PuiDirtyGuardService._registeredDirtyGuards.add(this.dirtyGuardHandler);
        canDeactivateGuards.push(this.dirtyGuardHandler);

        const removeDirtyGuards = this._removeGuardsHandler;
        this._removeGuardsHandler = () => {
            removeDirtyGuards();
            const i = canDeactivateGuards.indexOf(this.dirtyGuardHandler);
            if (i !== -1) {
                canDeactivateGuards.splice(i, 1);
            }
        };
    }

    private async _triggerUnsavedChangesHandlerForAnyRoute(handler: (discardChanges: boolean) => void) {
        if (!this.disabled) {
            let handled = false;
            trace(
                'PuiDirtyGuardService',
                '_triggerUnsavedChangesHandlerForAnyRoute',
                this._activeComponentInstanceStates
            );
            for (const state of this._activeComponentInstanceStates) {
                if (!state.dirty && !('formState$' in state.component) && !('canDeactivate' in state.component)) {
                    continue;
                } else {
                    trace('PuiDirtyGuardService', '_triggerUnsavedChangesHandlerForAnyRoute', 'checking', state);
                    await runInInjectionContext(this.injector, async () => {
                        const result = await firstValueFromMaybeAsync(
                            this.dirtyGuardHandler(
                                state.component,
                                null as unknown as ActivatedRouteSnapshot, // Our dirty guard handler does not use these params
                                null as unknown as RouterStateSnapshot,
                                null as unknown as RouterStateSnapshot
                            )
                        );

                        handled = true;

                        if (result) {
                            this.globalRouteGuardService.overrideDisableAllGuards = true;
                            await handler(true);
                        } else {
                            await handler(false);
                        }
                    });
                    break;
                }
            }

            if (!handled) {
                await handler(true);
            }
            setTimeout(() => {
                this.globalRouteGuardService.overrideDisableAllGuards = false;
            });
        } else {
            trace('PuiDirtyGuardService', '_triggerUnsavedChangesHandlerForAnyRoute', 'disabled');
        }
    }
}
