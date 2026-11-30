import { DecimalPipe } from '@angular/common';
import { AfterContentChecked, Directive, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { PuiFormFieldService } from './form-field.service';
import { PuiMarkControlService } from './mark-control.service';
import { PuiReadonlyDirective } from './readonly.directive';

/**
 * Directive that provides form field behavior.
 */
@Directive({
    selector: '[puiFormField]',
    providers: [PuiFormFieldService, DecimalPipe],
    standalone: true,
})
export class PuiFormFieldDirective implements AfterContentChecked {
    private readonly _formFieldService = inject(PuiFormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    protected readonly ngControlSignal = toSignal(this._formFieldService.ngControl$);

    public readonly isReadonlySignal = toSignal(this._readonlyDirective?.isReadonly$ ?? of(false));

    public constructor() {
        const markControlService = inject(PuiMarkControlService, { optional: true });
        markControlService?.touched$.pipe(takeUntilDestroyed()).subscribe(() => {
            this._formFieldService.markAsTouched();
        });
    }

    public ngAfterContentChecked() {
        // The form control behind the NgControl can change without an event, e.g. when a new FormGroup is bound to [formGroup].
        // This has to run after the inputs of the content are set: the forms directives that rebind the control
        // (e.g. [formGroup] on the same element or [formControl] on a projected input) do this in their ngOnChanges,
        // which can run after the ngDoCheck of this directive.
        this._formFieldService.checkBoundControl();
    }
}
