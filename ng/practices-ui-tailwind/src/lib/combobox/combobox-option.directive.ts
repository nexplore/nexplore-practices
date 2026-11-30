import { Directive, TemplateRef, inject } from '@angular/core';

export interface PuiComboboxOptionContext<T> {
    /** The item of the option. */
    $implicit: T;
    /** Whether the item is selected. */
    selected: boolean;
}

/**
 * Custom content of the options of a `pui-combobox`.
 *
 * ```html
 * <pui-combobox puiInput [items]="people" bindLabel="name" bindValue="id" formControlName="person">
 *     <ng-template puiComboboxOption let-person>{{ person.name }} <small>{{ person.email }}</small></ng-template>
 * </pui-combobox>
 * ```
 */
@Directive({
    standalone: true,
    selector: 'ng-template[puiComboboxOption]',
})
export class PuiComboboxOptionDirective<T = unknown> {
    readonly template = inject<TemplateRef<PuiComboboxOptionContext<T>>>(TemplateRef);

    static ngTemplateContextGuard<T>(
        _directive: PuiComboboxOptionDirective<T>,
        _context: unknown,
    ): _context is PuiComboboxOptionContext<T> {
        return true;
    }
}
