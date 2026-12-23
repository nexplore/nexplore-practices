import { Component, ChangeDetectionStrategy } from '@angular/core';
import { PuibeIconLoginComponent, PuibeToastActionDirective, PuibeToastComponent } from '@nexplore/practices-ui-ktbe';

@Component({
    standalone: true,
    selector: 'app-toasts',
    templateUrl: './toasts.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [PuibeIconLoginComponent, PuibeToastComponent, PuibeToastActionDirective],
})
export class ToastsComponent {
    public visible = false;

    public toggleDetails() {
        this.visible = !this.visible;
    }

    public close() {
        console.log('implement custom closing logic here!');
    }
}
