import { animate, AnimationTriggerMetadata, style, transition, trigger } from '@angular/animations';
import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PuibeIconArrowComponent } from '../../icons/icon-arrow.component';
import { PuibeIconCloseComponent } from '../../icons/icon-close.component';

export const panelExpansionAnimation: AnimationTriggerMetadata = trigger('sidePanelAnim', [
    transition(':enter', [
        style({ width: '0px', minWidth: '0px', overflow: 'hidden' }),
        animate('225ms cubic-bezier(0.4,0.0,0.2,1)', style({ width: '*', minWidth: '*', overflow: 'hidden' })),
    ]),

    transition(':leave', [
        style({ width: '*', overflow: 'hidden' }),
        animate('225ms cubic-bezier(0.4,0.0,0.2,1)', style({ width: '0', minWidth: '0', overflow: 'hidden' })),
    ]),
]);

@Component({
    standalone: true,
    selector: 'puibe-side-navigation-pane',
    templateUrl: './side-navigation-pane.component.html',
    imports: [TranslatePipe, PuibeIconCloseComponent, PuibeIconArrowComponent, A11yModule],
    changeDetection: ChangeDetectionStrategy.Eager,
    animations: [panelExpansionAnimation],
})
export class PuibeSideNavigationPaneComponent {
    @Input() public heading: string;

    @Input() public open: boolean;
    @Output() public openChange = new EventEmitter<boolean>();

    @Output() public backClick = new EventEmitter<void>();

    @Input() public canClose: boolean;

    @Input() public canGoBack: boolean;

    @Input() public noHeader: boolean;

    @ViewChild('contentRef') public contentRef: ElementRef<HTMLDivElement>;

    /** @internal For debugging and diagnostics only (Angular Dev tools)  */
    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: route data of an exported component, see #161
    public data: any;

    constructor(private elementRef: ElementRef<HTMLElement>) {}

    public close() {
        this.openChange.emit(false);
    }

    public back() {
        this.backClick.emit();
    }

    public scrollIntoView() {
        this.elementRef.nativeElement.scrollIntoView({ behavior: 'smooth' });
    }

    public focusFirstItem(selector?: string, options?: FocusOptions) {
        this.contentRef?.nativeElement
            .querySelector<HTMLElement>(`${selector ?? 'puibe-side-navigation-item'} > [data-nav-btn]`)
            ?.focus(options);
    }

    public onClickFooter(event: PointerEvent) {
        const target = event.target as HTMLElement;
        // If a link was clicked, close the nav pane
        if (target.matches('a, button, [routerLink]')) {
            this.openChange.emit(false);
        }
    }
}
