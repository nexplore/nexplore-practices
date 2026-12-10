import { Directive } from '@angular/core';

@Directive({
    selector: '[puiTableCell][hoverEmphasis]',
    host: {
        class: 'group-hover:decoration-brand group-hover:underline',
    },
})
export class PuiTableHoverEmphasisDirective {}
