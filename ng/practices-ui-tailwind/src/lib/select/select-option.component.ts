import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    standalone: true,
    selector: 'pui-select-option',
    templateUrl: './select-option.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiSelectOptionComponent<T> {
    readonly item = input.required<T>();

    readonly bindLabel = input.required<keyof T>();

    readonly bindMetadata = input.required<keyof T>();
}
