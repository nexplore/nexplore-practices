import { Directive } from '@angular/core';

@Directive({
    selector: '[puiTableCell][hoverEmphasis]',
    host: {
        class: 'pui-table-hover-emphasis',
    },
})
export class PuiTableHoverEmphasisDirective {}
