import { Directive } from '@angular/core';

@Directive({
    selector: 'pui-table-cell[hoverEmphasis]',
    host: {
        class: 'group-hover:decoration-brand group-hover:underline',
    },
})
export class PuiTableHoverEmphasisDirective {}
