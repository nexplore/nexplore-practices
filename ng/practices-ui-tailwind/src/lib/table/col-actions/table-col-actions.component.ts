import { CdkMenuModule, CdkMenuTrigger } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    HostBinding,
    TemplateRef,
    ViewContainerRef,
    inject,
    input,
    viewChild,
} from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { startWith, takeUntil } from 'rxjs';
import { PuiIconOptionsComponent } from '../../icons/icon-options.component';

@Component({
    standalone: true,
    selector: 'pui-table-col-actions',
    templateUrl: 'table-col-actions.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet, PuiIconOptionsComponent, CdkMenuModule],
})
export class PuiTableColActionsComponent implements AfterViewInit {
    private readonly _destroyService = inject(DestroyService);

    @HostBinding('class')
    className = 'flex gap-1';

    readonly showOptionsMenu = input(false);

    readonly cdkMenuTriggerFor = viewChild(CdkMenuTrigger);
    readonly contentTemplate = viewChild<TemplateRef<unknown>>('contentTemplate');
    readonly menuItemsSlot = viewChild('menuItemsSlot', { read: ViewContainerRef });

    ngAfterViewInit(): void {
        if (this.showOptionsMenu()) {
            /* if the menu is closed the template ref has to be inserted in a hidden field for the rowAction to work properly */
            const contentTemplate = this.contentTemplate();
            this.cdkMenuTriggerFor()
                ?.closed.pipe(startWith(true), takeUntil(this._destroyService))
                .subscribe(() => {
                    if (contentTemplate) {
                        this.menuItemsSlot()?.insert(contentTemplate.createEmbeddedView({}));
                    }
                });
        }
    }
}
