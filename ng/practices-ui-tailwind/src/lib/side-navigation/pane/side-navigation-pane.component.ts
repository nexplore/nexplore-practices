import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconArrowComponent } from '../../icons/icon-arrow.component';
import { PuiIconCloseComponent } from '../../icons/icon-close.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-navigation-pane',
    templateUrl: './side-navigation-pane.component.html',
    imports: [TranslateModule, PuiIconCloseComponent, PuiIconArrowComponent, A11yModule],
    host: { class: 'pui-side-navigation-pane' },
})
export class PuiSideNavigationPaneComponent {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly heading = input('');
    readonly open = input(false);
    readonly openChange = output<boolean>();

    readonly backClick = output<void>();

    readonly canClose = input(false);
    readonly canGoBack = input(false);
    readonly noHeader = input(false);

    readonly contentRef = viewChild<ElementRef<HTMLDivElement>>('contentRef');

    /** @internal For debugging and diagnostics only (Angular Dev tools) */
    readonly data = input<unknown>(undefined);

    close() {
        this.openChange.emit(false);
    }

    back() {
        this.backClick.emit();
    }

    scrollIntoView() {
        this.elementRef.nativeElement.scrollIntoView({ behavior: 'smooth' });
    }

    focusFirstItem(selector?: string) {
        this.contentRef()
            ?.nativeElement.querySelector<HTMLElement>(`${selector ?? 'pui-side-navigation-item'} > [data-nav-btn]`)
            ?.focus();
    }

    onClickFooter(event: Event) {
        const target = event.target as HTMLElement;
        if (target.matches('a, button, [routerLink]')) {
            this.openChange.emit(false);
        }
    }
}
