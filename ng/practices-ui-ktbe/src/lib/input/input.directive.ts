import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    ElementRef,
    HostBinding,
    HostListener,
    input,
    Input,
    numberAttribute,
    OnInit,
    Self,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { DestroyService } from '@nexplore/practices-ui';
import { takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { setHostAttr, setHostClassNames } from '../util/utils';

const className =
    'bg-white disabled:bg-light-gray w-full border scrollbar-thin border-l-ktbe-6 border-solid pl-6 pr-ktbe-15 text-black placeholder:text-dark-gray placeholder-shown:text-dark-gray';
const inputClassNames = 'h-ktbe-15';
const textAreaClassNames = 'py-ktbe-4.5 min-h-20';

const validClassNames =
    'border-black placeholder-shown:border-dark-gray placeholder-shown:border-l placeholder-shown:pl-ktbe-7.5';
const invalidClassNames = 'border-red placeholder-shown:border-l-ktbe-6 placeholder-shown:pl-6';

// The vertical padding (py-ktbe-4.5) and border of a textarea, see className and textAreaClassNames. The row limits
// add them to the rows in CSS, so the browser keeps the limits up to date when the font size or line height changes.
const textAreaPaddingAndBorderY = '2.25rem + 2px';
// The min-height of a textarea (min-h-20), see textAreaClassNames.
const textAreaMinHeight = '5rem';

// Only where field-sizing works: without it the textarea keeps a fixed height and needs its resize handle.
// One row while the placeholder is shown, raised by the min-height: the (label as) placeholder text does not size an
// empty textarea, so it keeps its height when puibe-form-field swaps the placeholder on focus.
const autosizeClassNames =
    'field-sizing-content supports-[field-sizing:content]:resize-none supports-[field-sizing:content]:placeholder-shown:h-[calc(1lh+2.25rem+2px)]';

type HeightLimitProperty = 'minHeight' | 'maxHeight';

function toOptionalRows(value: unknown): number | undefined {
    const rows = numberAttribute(value, NaN);
    return Number.isFinite(rows) && rows > 0 ? rows : undefined;
}

/** The height of `rows` lines of text, including the vertical padding and border of the textarea. */
function heightForRows(rows: number): string {
    return `calc(${rows}lh + ${textAreaPaddingAndBorderY})`;
}

@Directive({
    standalone: true,
    selector: 'input[puibeInput], textarea[puibeInput], [puibeInputGeneric]',
    providers: [DestroyService],
})
export class PuibeInputDirective implements OnInit {
    @HostListener('blur')
    onBlur() {
        if (this._elementRef.nativeElement.type !== 'file') {
            this._formFieldService.markAsTouched();
        }
    }

    @Input('aria-describedby')
    ariaDescribedby: string;

    @Input()
    valueFormatter: (value: string) => string;

    @Input()
    set id(value: string) {
        this._formFieldService.setId(value);
    }

    @Input()
    set placeholder(value: string) {
        this._formFieldService.setElementPlaceholder(value);
    }

    get placeholder(): string {
        return this._formFieldService.getElementPlaceholder();
    }

    /**
     * Textareas only: grows and shrinks the textarea with its content, using CSS `field-sizing: content`.
     * Browsers without `field-sizing` support show a textarea with a fixed height and a scrollbar.
     */
    public readonly puibeAutosize = input(false, { transform: booleanAttribute });

    /** With `puibeAutosize`: minimum height in rows. Without it the textarea keeps its default minimum height. */
    public readonly minRows = input<number | undefined, unknown>(undefined, { transform: toOptionalRows });

    /** With `puibeAutosize`: maximum height in rows. Above it the textarea scrolls. */
    public readonly maxRows = input<number | undefined, unknown>(undefined, { transform: toOptionalRows });

    @HostBinding('class')
    className = className;

    private readonly _autosize = computed(
        () => this._elementRef.nativeElement instanceof HTMLTextAreaElement && this.puibeAutosize()
    );

    private readonly _rowLimits = computed(() => {
        const minRows = this.minRows();
        const maxRows = this.maxRows();
        if (!this._autosize()) {
            return { minHeight: null, maxHeight: null };
        }

        const maxHeight = maxRows ? heightForRows(maxRows) : null;
        // min-height wins over max-height: neither a larger minRows nor the default min-height may keep the
        // textarea taller than maxRows.
        const minHeight = minRows ? heightForRows(maxRows ? Math.min(minRows, maxRows) : minRows) : null;
        return {
            minHeight: minHeight ?? (maxHeight ? `min(${textAreaMinHeight}, ${maxHeight})` : null),
            maxHeight,
        };
    });

    /** The height limits set by the directive, and the inline values they replaced. */
    private readonly _heightLimits: Record<HeightLimitProperty, { applied: string; previous: string }> = {
        minHeight: { applied: '', previous: '' },
        maxHeight: { applied: '', previous: '' },
    };
    private _autosizeClassesApplied = false;

    constructor(
        private _elementRef: ElementRef<HTMLInputElement | HTMLTextAreaElement>,
        @Self() private _ngControl: NgControl,
        private _formFieldService: FormFieldService,
        private _destroy$: DestroyService
    ) {
        // Not as host style bindings: those would drop a min-height or max-height in the consumer's style attribute,
        // even without autosize.
        effect(() => {
            const { minHeight, maxHeight } = this._rowLimits();
            const autosize = this._autosize();
            // Remove the classes only if the directive added them: a consumer may use them without puibeAutosize.
            if (autosize || this._autosizeClassesApplied) {
                setHostClassNames({ [autosizeClassNames]: autosize }, this._elementRef);
                this._autosizeClassesApplied = autosize;
            }
            this._setHeightLimit('minHeight', minHeight);
            this._setHeightLimit('maxHeight', maxHeight);
        });
    }

    /**
     * Sets a height limit, or removes the one set before and restores the inline value it replaced.
     * Leaves a limit alone that someone else changed in the meantime.
     */
    private _setHeightLimit(property: HeightLimitProperty, value: string | null) {
        const style = this._elementRef.nativeElement.style;
        const limit = this._heightLimits[property];
        if (value) {
            if (!limit.applied || style[property] !== limit.applied) {
                limit.previous = style[property];
            }
            style[property] = value;
            // Compare later with the value as the browser serializes it, not with the string set here.
            limit.applied = style[property];
        } else if (limit.applied) {
            if (style[property] === limit.applied) {
                style[property] = limit.previous;
            }
            limit.applied = '';
            limit.previous = '';
        }
    }

    ngOnInit() {
        this._formFieldService.registerNgControl(this._ngControl, this._elementRef.nativeElement);

        setHostClassNames(
            {
                [inputClassNames]: this._elementRef.nativeElement instanceof HTMLInputElement,
                [textAreaClassNames]: this._elementRef.nativeElement instanceof HTMLTextAreaElement,
            },
            this._elementRef
        );

        this._formFieldService.id$.pipe(takeUntil(this._destroy$)).subscribe((id) => {
            setHostAttr('id', id, this._elementRef);

            const ariaDescribedByError = `${id}-error`;
            const ariaDescribedByCustom = `${id}-description`;

            const ids = [this.ariaDescribedby, ariaDescribedByError, ariaDescribedByCustom].filter(Boolean).join(' ');
            setHostAttr('aria-describedby', ids, this._elementRef);
        });
        this._formFieldService.isRequired$.pipe(takeUntil(this._destroy$)).subscribe((isRequired) => {
            setHostAttr('required', isRequired, this._elementRef);
        });
        this._formFieldService.displayAsInvalid$.pipe(takeUntil(this._destroy$)).subscribe((displayAsInvalid) => {
            setHostClassNames(
                { [invalidClassNames]: displayAsInvalid, [validClassNames]: !displayAsInvalid },
                this._elementRef
            );
        });

        if (this.valueFormatter) {
            this._formFieldService.value$.pipe(takeUntil(this._destroy$)).subscribe((value: string) => {
                if (value) {
                    const formattedValue = this.valueFormatter(value);
                    if (value !== formattedValue) {
                        const cursorPos = this._elementRef.nativeElement.selectionStart;

                        /*  calculate new cursorPos.
                        
                            WARNING: This Solution has its limitations(e.q. if the
                            formatter padds the string to 10 digits this will also happens to the substring before the cursor,
                            therefore the cursor would always jump to the end of the string.) */

                        const substringBeforeCursor = value.substring(0, cursorPos);
                        const newCursorPos =
                            cursorPos +
                            this.valueFormatter(substringBeforeCursor).length -
                            substringBeforeCursor.length;

                        // set formattedValue
                        this._ngControl.control.setValue(formattedValue);

                        this._elementRef.nativeElement.selectionStart = this._elementRef.nativeElement.selectionEnd =
                            newCursorPos;
                    }
                }
            });
        }

        // Displays the label as placeholder, until focused, then switches to actual placeholder (if defined)
        this._formFieldService.placeholder$.pipe(takeUntil(this._destroy$)).subscribe((placeholder) => {
            setHostAttr('placeholder', placeholder, this._elementRef);
        });
    }
}
