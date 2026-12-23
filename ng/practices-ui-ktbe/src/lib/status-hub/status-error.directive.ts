import { Directive, TemplateRef, inject } from '@angular/core';
import { StatusTemplateContext } from '../status-toast/status-toast.component';

@Directive({
    selector: '[puibeIfErrorStatus]',
    standalone: true,
})
export class PuibeErrorStatusDirective {
    public readonly templateRef = inject<TemplateRef<StatusTemplateContext<any>>>(TemplateRef);

    // Make sure the template checker knows the type of the context with which the
    // template of this directive will be rendered
    public static ngTemplateContextGuard(
        _directive: PuibeErrorStatusDirective,
        _context: unknown
    ): _context is StatusTemplateContext<any> {
        return true;
    }
}
