import { DIALOG_DATA, DialogModule, DialogRef } from '@angular/cdk/dialog';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import {
    PuibeButtonDirective,
    PuibeFlyoutComponent,
    PuibeFlyoutContentDirective,
    PuibeFlyoutFooterActionDirective,
    PuibeFlyoutTitleDirective,
} from '@nexplore/practices-ui-ktbe';

interface Data {
    name: string;
}

@Component({
    standalone: true,
    selector: 'app-flyout',
    templateUrl: 'flyout.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        DialogModule,
        PuibeFlyoutComponent,
        PuibeFlyoutContentDirective,
        PuibeFlyoutTitleDirective,
        PuibeFlyoutFooterActionDirective,
        PuibeButtonDirective,
    ],
})
export class AppFlyoutComponent {
    public dialogRef = inject(DialogRef);
    public data = inject<Data>(DIALOG_DATA);
}
