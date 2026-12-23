import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
    standalone: true,
    selector: 'puibe-select-option',
    templateUrl: './select-option.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuibeSelectOptionComponent<T> {
    @Input()
    public item!: T;

    @Input()
    public bindLabel!: keyof T;

    @Input()
    public bindMetadata!: keyof T;
}
