import { Directive, TemplateRef, inject } from '@angular/core';
import { StatusTemplateContext } from '../status-toast/status-toast.component';

@Directive({
    selector: '[puibeIfErrorStatus]',
    standalone: true,
})
export class PuibeErrorStatusDirective {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: property type, see #161
    public readonly templateRef = inject<TemplateRef<StatusTemplateContext<any>>>(TemplateRef);

    // Make sure the template checker knows the type of the context with which the
    // template of this directive will be rendered
    public static ngTemplateContextGuard(
        _directive: PuibeErrorStatusDirective,
        _context: unknown
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: template context guard of an exported directive, see #161
    ): _context is StatusTemplateContext<any> {
        return true;
    }
}
