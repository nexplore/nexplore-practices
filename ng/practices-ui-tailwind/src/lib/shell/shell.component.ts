import { ChangeDetectionStrategy, Component, ElementRef, inject, input, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, Routes } from '@angular/router';
import { debounceTime, filter } from 'rxjs';
import { PuiBreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { PuiContainerDirective } from '../common/container.directive';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiStickyDirective } from '../util/sticky.directive';

export type AutofocusContentOnRouterNavigationConfig = {
    /**
     * If `true`, the first (initial) navigation event will be skipped.
     *
     * Default: `true`
     */
    skipFirst: boolean;

    /**
     * If `true`, the first focusable element will be focused.
     *
     * - First, it searches for elements with `autofocus` and `cdkFocusInitial` attributes.
     * - If none found, it looks for the `main` element or any form element or button.
     *
     * Default: `true`
     */
    focus: boolean;

    /**
     * If `true`, the to be focused element will be scrolled into view.
     *
     * The viewport will be scrolled to the top of the document, as long as the focused element will be inside the visible viewport.
     *
     * Default: `true`
     */
    scrollIntoView: boolean;
};

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-shell',
    templateUrl: './shell.component.html',
    imports: [PuiContainerDirective, PuiBreadcrumbComponent, PuiIconSpinnerComponent, PuiStickyDirective],
    host: { class: 'pui-shell' },
})
export class PuiShellComponent {
    private _router = inject(Router, { optional: true });

    readonly hideBreadcrumbs = input(false);

    readonly breadcrumbsRouterConfig = input<boolean | Routes>(true);

    readonly stickyBreadcrumbs = input(false);

    readonly breadcrumbsAlwaysShowHome = input(false);

    readonly loading = input(false);

    /**
     * Set `true` to automaticly focus the first element in the content, whenever a navigation occurs.
     *
     * Respects the attributes `autofocus` and `cdkFocusInitial`
     */
    readonly autofocusContentOnRouterNavigation = input(false);

    /**
     * Only applies if `autofocusContentOnRouterNavigation` is set to `true`.
     * Configures the behavior of the autofocus.
     */
    readonly autofocusContentOnRouterNavigationConfig = input<AutofocusContentOnRouterNavigationConfig>({
        skipFirst: true,
        focus: true,
        scrollIntoView: true,
    });

    readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');

    constructor() {
        let isFirstNavigation = true;

        // debounceTime: wait for the navigated content to be rendered before focusing it
        this._router?.events
            .pipe(
                filter((ev) => ev instanceof NavigationEnd),
                debounceTime(10),
                takeUntilDestroyed(),
            )
            .subscribe(() => {
                const config = this.autofocusContentOnRouterNavigationConfig();
                const skip = isFirstNavigation && config.skipFirst;
                isFirstNavigation = false;

                const contentRef = this.contentRef();
                if (skip || !this.autofocusContentOnRouterNavigation() || !contentRef) {
                    return;
                }

                const contentEl = contentRef.nativeElement;
                const elementToFocus =
                    contentEl.querySelector<HTMLElement>('[autofocus], [cdkfocusinitial]') ??
                    contentEl.querySelector<HTMLElement>(
                        'main[tabindex], [tabindex]:not([tabindex^="-"]), a, button, input, textarea, select',
                    );

                if (elementToFocus && config.focus) {
                    elementToFocus.focus();
                }

                if (config.scrollIntoView) {
                    if (!elementToFocus || this._isElementInsideViewportFromDocumentTop(elementToFocus)) {
                        document.body.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                        elementToFocus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
            });
    }

    private _isElementInsideViewportFromDocumentTop(elementToFocus: HTMLElement) {
        return elementToFocus && elementToFocus.getBoundingClientRect().top + window.scrollY < window.innerHeight;
    }
}
