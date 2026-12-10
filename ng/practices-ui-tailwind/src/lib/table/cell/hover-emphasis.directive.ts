import { Directive } from '@angular/core';

@Directive({
    selector: '[puiTableCell][hoverEmphasis]',
    host: {
        class: 'group-hover:decoration-primary group-hover:underline',
    },
})
export class PuiTableHoverEmphasisDirective {}
