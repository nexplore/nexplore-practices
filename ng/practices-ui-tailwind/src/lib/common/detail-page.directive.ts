import { Directive, HostBinding } from '@angular/core';

@Directive({
    selector: '[puiDetailPage]',
})
export class PuiDetailPageDirective {
    @HostBinding('class')
    className = 'mt-[2.8rem] md:mt-[7.2rem] lg:mt-[10.3rem]';
}
