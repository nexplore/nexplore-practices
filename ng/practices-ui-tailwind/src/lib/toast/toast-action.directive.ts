import { Directive } from '@angular/core';

@Directive({
    selector: 'a[puiToastAction], button[puiToastAction]',
    host: {
        class: 'pui-toast-action',
    },
})
export class PuiToastActionDirective {}
