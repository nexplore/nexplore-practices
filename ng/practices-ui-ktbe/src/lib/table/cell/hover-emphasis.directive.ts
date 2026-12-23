import { Directive, HostBinding } from '@angular/core';
@Directive({
    standalone: true,
    // eslint-disable-next-line @angular-eslint/directive-selector -- renaming the selector is a breaking change
    selector: 'puibe-table-cell[hoverEmphasis]',
})
export class PuibeTableHoverEmphasisDirective {
    @HostBinding('class')
    public className = 'group-hover:decoration-red group-hover:underline';
}
