import { Directive, ElementRef, HostBinding, HostListener, OnInit, effect, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { DestroyService } from '@nexplore/practices-ui';
import { takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { setHostAttr, setHostClassNames } from '../util/utils';

const className =
    'bg-bglight disabled:bg-light-gray w-full border scrollbar-thin border-l-pui-controlinvalidbordersize border-solid pl-6 pr-pui-controlsize text-foreground placeholder:text-dark-gray placeholder-shown:text-dark-gray';
const inputClassNames = 'h-pui-controlsize';
const textAreaClassNames = 'py-pui-4.5 min-h-20';

const validClassNames =
    'border-bordercontrol placeholder-shown:border-bordercontrol-placeholdershown placeholder-shown:border-l placeholder-shown:pl-pui-7.5';
const invalidClassNames = 'border-red placeholder-shown:border-l-pui-controlinvalidbordersize placeholder-shown:pl-6';

@Directive({
    standalone: true,
    selector: 'input[puiInput], textarea[puiInput], [puiInputGeneric]',
    providers: [DestroyService],
})
export class PuiInputDirective implements OnInit {
    private _elementRef = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
    private _ngControl = inject(NgControl, { self: true });
    private _formFieldService = inject(FormFieldService);
    private _destroy$ = inject(DestroyService);

    @HostListener('blur')
    onBlur() {
        if (this._elementRef.nativeElement.type !== 'file') {
            this._formFieldService.markAsTouched();
        }
    }

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    readonly valueFormatter = input<(value: string) => string>();

    readonly id = input<string>();

    readonly placeholder = input<string>();

    @HostBinding('class')
    className = className;

    private _forwardedId: string | undefined;
    private _forwardedPlaceholder: string | undefined;

    constructor() {
        effect(() => this._forwardInputs());
    }

    ngOnInit() {
        // Forward bound values synchronously before registering (as the former setter inputs did); the effect keeps them in sync afterwards.
        this._forwardInputs();

        this._formFieldService.registerNgControl(this._ngControl, this._elementRef.nativeElement);

        setHostClassNames(
            {
                [inputClassNames]: this._elementRef.nativeElement instanceof HTMLInputElement,
                [textAreaClassNames]: this._elementRef.nativeElement instanceof HTMLTextAreaElement,
            },
            this._elementRef,
        );

        const _subId$ = this._formFieldService.id$.pipe(takeUntil(this._destroy$)).subscribe((id) => {
            setHostAttr('id', id, this._elementRef);

            const ariaDescribedByError = `${id}-error`;
            const ariaDescribedByCustom = `${id}-description`;

            const ids = [this.ariaDescribedby(), ariaDescribedByError, ariaDescribedByCustom].filter(Boolean).join(' ');
            setHostAttr('aria-describedby', ids, this._elementRef);
        });
        const _subRequired$ = this._formFieldService.isRequired$
            .pipe(takeUntil(this._destroy$))
            .subscribe((isRequired) => {
                setHostAttr('required', isRequired, this._elementRef);
            });
        const _subInvalid$ = this._formFieldService.displayAsInvalid$
            .pipe(takeUntil(this._destroy$))
            .subscribe((displayAsInvalid) => {
                const invalid = !!displayAsInvalid;
                setHostClassNames({ [invalidClassNames]: invalid, [validClassNames]: !invalid }, this._elementRef);
            });

        if (this.valueFormatter()) {
            const _subValue$ = this._formFieldService.value$
                .pipe(takeUntil(this._destroy$))
                .subscribe((value: string) => {
                    const valueFormatter = this.valueFormatter();
                    if (value && valueFormatter) {
                        const formattedValue = valueFormatter(value);
                        if (value !== formattedValue) {
                            const cursorPos = this._elementRef.nativeElement.selectionStart;

                            /*  calculate new cursorPos.
                        
                            WARNING: This Solution has its limitations(e.q. if the
                            formatter padds the string to 10 digits this will also happens to the substring before the cursor,
                            therefore the cursor would always jump to the end of the string.) */

                            if (cursorPos != null) {
                                const substringBeforeCursor = value.substring(0, cursorPos);
                                const newCursorPos =
                                    cursorPos +
                                    valueFormatter(substringBeforeCursor).length -
                                    substringBeforeCursor.length;

                                // set formattedValue
                                this._ngControl.control?.setValue(formattedValue);

                                this._elementRef.nativeElement.selectionStart =
                                    this._elementRef.nativeElement.selectionEnd = newCursorPos;
                            } else {
                                this._ngControl.control?.setValue(formattedValue);
                            }
                        }
                    }
                });
        }

        // Displays the label as placeholder, until focused, then switches to actual placeholder (if defined)
        const _subPlaceholder$ = this._formFieldService.placeholder$
            .pipe(takeUntil(this._destroy$))
            .subscribe((placeholder) => {
                setHostAttr('placeholder', placeholder, this._elementRef);
            });
    }

    /** Only forwards values that were actually bound, so the form field keeps its generated id / no placeholder otherwise. */
    private _forwardInputs() {
        const id = this.id();
        if (id !== undefined && id !== this._forwardedId) {
            this._forwardedId = id;
            this._formFieldService.setId(id);
        }

        const placeholder = this.placeholder();
        if (placeholder !== undefined && placeholder !== this._forwardedPlaceholder) {
            this._forwardedPlaceholder = placeholder;
            this._formFieldService.setElementPlaceholder(placeholder);
        }
    }
}
