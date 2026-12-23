import {
    afterEveryRender,
    afterRenderEffect,
    booleanAttribute,
    DestroyRef,
    Directive,
    ElementRef,
    HostBinding,
    HostListener,
    inject,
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
// Only where field-sizing works: without it the textarea keeps a fixed height and needs its resize handle.
// h-0 while the placeholder is shown: an empty textarea gets its min-height, the (label as) placeholder text does not
// size it, so it keeps its height when puibe-form-field swaps the placeholder on focus.
const autosizeClassNames =
    'field-sizing-content supports-[field-sizing:content]:resize-none supports-[field-sizing:content]:placeholder-shown:h-0';

type HeightLimitProperty = 'minHeight' | 'maxHeight';

function toOptionalRows(value: unknown): number | undefined {
    const rows = numberAttribute(value, NaN);
    return Number.isFinite(rows) && rows > 0 ? rows : undefined;
}

/**
 * The height of `rows` lines of text, including the vertical padding and border of a border-box element.
 * The rows use the `lh` unit, so the browser follows later changes of the font size or line height.
 */
function heightForRows(element: HTMLElement, rows: number): string {
    const paddingAndBorder = verticalPaddingAndBorder(element);
    return paddingAndBorder === undefined ? `${rows}lh` : `calc(${rows}lh + ${paddingAndBorder}px)`;
}

/** The current height of `rows` lines of text in pixels, as heightForRows computes it. */
function heightForRowsInPixels(element: HTMLElement, rows: number): number {
    const computed = getComputedStyle(element);
    const lineHeight = parseFloat(computed.lineHeight) || (parseFloat(computed.fontSize) || 16) * 1.2;
    return rows * lineHeight + (verticalPaddingAndBorder(element) ?? 0);
}

/** The vertical padding and border in pixels, or undefined for a content-box element, whose height excludes them. */
function verticalPaddingAndBorder(element: HTMLElement): number | undefined {
    const computed = getComputedStyle(element);
    if (computed.boxSizing === 'content-box') {
        return undefined;
    }
    return (
        (parseFloat(computed.paddingTop) || 0) +
        (parseFloat(computed.paddingBottom) || 0) +
        (parseFloat(computed.borderTopWidth) || 0) +
        (parseFloat(computed.borderBottomWidth) || 0)
    );
}

/**
 * What the row limits depend on besides the line height (which the `lh` unit follows by itself): box sizing, padding,
 * border, and the root font size of rem-based values such as the default min-height.
 */
function rowLimitsLayout(element: HTMLElement): string {
    const computed = getComputedStyle(element);
    return [
        computed.boxSizing,
        computed.paddingTop,
        computed.paddingBottom,
        computed.borderTopWidth,
        computed.borderBottomWidth,
        getComputedStyle(element.ownerDocument.documentElement).fontSize,
    ].join(' ');
}

/** Whether a computed min-height limits the height at all. */
function isMinHeightLimit(value: string): boolean {
    return !!value && value !== 'auto' && parseFloat(value) !== 0;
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

    private _autosizeApplied = false;
    private _rowLimitsPending = false;
    /** The height limits set by the directive, and the inline values they replaced. */
    private readonly _heightLimits: Record<HeightLimitProperty, { applied: string; previous: string }> = {
        minHeight: { applied: '', previous: '' },
        maxHeight: { applied: '', previous: '' },
    };
    /** Watches for layout changes the row limits depend on, see rowLimitsLayout. */
    private _rowLimitsObserver: ResizeObserver | undefined;
    private _rowLimitsLayout = '';

    constructor(
        private _elementRef: ElementRef<HTMLInputElement | HTMLTextAreaElement>,
        @Self() private _ngControl: NgControl,
        private _formFieldService: FormFieldService,
        private _destroy$: DestroyService
    ) {
        if (_elementRef.nativeElement instanceof HTMLTextAreaElement) {
            // After rendering, because the row heights need the computed line height, padding and border.
            afterRenderEffect(() => this._applyAutosize(this.puibeAutosize(), this.minRows(), this.maxRows()));

            // A textarea that is not in the DOM yet (e.g. in a readonly puibe-form-field) has no computed style:
            // compute the row heights at the first render after it was inserted.
            afterEveryRender(() => {
                if (this._rowLimitsPending) {
                    this._applyAutosize(this.puibeAutosize(), this.minRows(), this.maxRows());
                }
            });

            inject(DestroyRef).onDestroy(() => this._observeRowLimitsLayout(false));
        }
    }

    private _applyAutosize(autosize: boolean, minRows: number | undefined, maxRows: number | undefined) {
        const element = this._elementRef.nativeElement;
        if (!autosize && !this._autosizeApplied) {
            return;
        }

        this._autosizeApplied = autosize;
        setHostClassNames({ [autosizeClassNames]: autosize }, this._elementRef);

        const needsComputedStyle = autosize && (minRows || maxRows);
        this._rowLimitsPending = !!needsComputedStyle && !element.isConnected;
        if (this._rowLimitsPending) {
            return;
        }

        const maxHeight = autosize && maxRows ? heightForRows(element, maxRows) : '';
        let minHeight = autosize && minRows ? heightForRows(element, minRows) : '';
        // min-height wins over max-height: neither a larger minRows nor a default min-height (e.g. min-h-20) may keep
        // the textarea taller than maxRows.
        if (maxHeight && minHeight && minRows && maxRows && minRows > maxRows) {
            minHeight = maxHeight;
        } else if (maxHeight && maxRows && !minHeight) {
            const defaultMinHeight = this._minHeightWithoutOwnLimit();
            if (
                isMinHeightLimit(defaultMinHeight) &&
                parseFloat(defaultMinHeight) > heightForRowsInPixels(element, maxRows)
            ) {
                minHeight = `min(${defaultMinHeight}, ${maxHeight})`;
            }
        }

        this._setHeightLimit('minHeight', minHeight);
        this._setHeightLimit('maxHeight', maxHeight);
        this._observeRowLimitsLayout(!!needsComputedStyle);
    }

    /**
     * The row limits contain measured pixel values (padding, border, default min-height). A change of them, e.g. by a
     * stylesheet that loads after the first render or a rem-based padding at a breakpoint, changes the size of the
     * content box: compute the limits again then. The textarea growing with its content does not change the layout.
     */
    private _observeRowLimitsLayout(observe: boolean) {
        const element = this._elementRef.nativeElement;
        if (!observe) {
            this._rowLimitsObserver?.disconnect();
            this._rowLimitsObserver = undefined;
            return;
        }

        this._rowLimitsLayout = rowLimitsLayout(element);
        if (!this._rowLimitsObserver && typeof ResizeObserver !== 'undefined') {
            this._rowLimitsObserver = new ResizeObserver(() => {
                if (rowLimitsLayout(element) !== this._rowLimitsLayout) {
                    this._applyAutosize(this.puibeAutosize(), this.minRows(), this.maxRows());
                }
            });
            this._rowLimitsObserver.observe(element);
        }
    }

    /** The computed min-height from the CSS classes and the consumer, without the one set by the directive. */
    private _minHeightWithoutOwnLimit(): string {
        const element = this._elementRef.nativeElement;
        const limit = this._heightLimits.minHeight;
        if (!limit.applied || element.style.minHeight !== limit.applied) {
            return getComputedStyle(element).minHeight;
        }

        element.style.minHeight = limit.previous;
        const minHeight = getComputedStyle(element).minHeight;
        element.style.minHeight = limit.applied;
        return minHeight;
    }

    /**
     * Sets a height limit, or removes the one set before and restores the inline value it replaced.
     * Leaves a limit alone that someone else changed in the meantime.
     */
    private _setHeightLimit(property: HeightLimitProperty, value: string) {
        const style = this._elementRef.nativeElement.style;
        const limit = this._heightLimits[property];
        if (value) {
            if (!limit.applied || style[property] !== limit.applied) {
                limit.previous = style[property];
            }
            style[property] = value;
            // Compare later with the value as the browser serializes it (e.g. rounded), not with the string set here.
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
