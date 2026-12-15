import { CdkMenuModule, CdkMenuTrigger } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    HostBinding,
    Input,
    TemplateRef,
    ViewChild,
    ViewContainerRef,
    inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { PuibeIconOptionsComponent } from '../../icons/icon-options.component';

@Component({
    standalone: true,
    selector: 'puibe-table-col-actions',
    templateUrl: 'table-col-actions.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, PuibeIconOptionsComponent, CdkMenuModule],
})
export class PuibeTableColActionsComponent implements AfterViewInit {
    @HostBinding('class')
    className = 'flex gap-1';

    @Input()
    showOptionsMenu = false;

    @ViewChild(CdkMenuTrigger) cdkMenuTriggerFor: CdkMenuTrigger;
    @ViewChild('contentTemplate') contentTemplate: TemplateRef<unknown>;
    @ViewChild('menuItemsSlot', { read: ViewContainerRef }) menuItemsSlot: ViewContainerRef;

    // takeUntilDestroyed instead of DestroyService: the component did not provide DestroyService itself, so it failed with
    // NG0201 outside of a component that provides it.
    private readonly _destroyRef = inject(DestroyRef);

    ngAfterViewInit(): void {
        if (this.showOptionsMenu) {
            /* if the menu is closed the template ref has to be inserted in a hidden field for the rowAction to work properly */
            this.cdkMenuTriggerFor.closed.pipe(startWith(true), takeUntilDestroyed(this._destroyRef)).subscribe(() => {
                this.menuItemsSlot.insert(this.contentTemplate.createEmbeddedView({}));
            });
        }
    }
}
