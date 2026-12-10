import { booleanAttribute, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Clicking anywhere on the row triggers the row action (the element marked with `puiTableRowAction`).
 */
@Directive({
    selector: 'tr[puiTableRow][puiTableRowActionTrigger]',
    host: {
        '[class.cursor-pointer]': '!disabled()',
        '[class.hover:bg-very-light-secondary]': '!disabled()',
        '(click)': 'onClick($event.target)',
    },
})
export class PuiTableRowActionTriggerDirective {
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly disabled = input(false, { alias: 'puiTableRowActionTriggerDisabled', transform: booleanAttribute });

    onClick(target: EventTarget | null) {
        if (this.disabled()) {
            return;
        }

        const host = this._elementRef.nativeElement;
        const targetNode = target instanceof Node ? target : null;

        const colActionsElement = host.querySelector('pui-table-col-actions');
        if (colActionsElement?.contains(targetNode)) {
            return;
        }

        const selectionCheckbox = host.querySelector('pui-table-selection-checkbox');
        if (selectionCheckbox?.contains(targetNode)) {
            return;
        }

        const rowActionElement =
            host.querySelector<HTMLElement>(':is(a, button)[puiTableRowAction], [puiTableRowAction] :is(a, button)') ??
            host.querySelector<HTMLElement>('[puiTableRowAction]');

        if (rowActionElement && !rowActionElement.contains(targetNode)) {
            rowActionElement.click();
        }
    }
}
