import {
    AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    Directive,
    ElementRef,
    HostBinding,
    HostListener,
    OnInit,
    ViewContainerRef,
    ViewEncapsulation,
    effect,
    inject,
    input,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { DestroyService } from '@nexplore/practices-ui';
import { NgSelectComponent } from '@ng-select/ng-select';
import { TranslateService } from '@ngx-translate/core';
import { takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { FORM_CONFIG, FormConfig } from '../form/form.config';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';
import { PuiIconSearchComponent } from '../icons/icon-search.component';
import { isDefinedAndNotEmptyArray, setAttr, setHostClassNames } from '../util/utils';
import { readNgSelectProp, writeNgSelectProp } from './ng-select-props';

const baseArrowIconClassName = 'transition-transform duration-300 ease-in-out flex flex-col justify-center scale-50';
const arrowDownIconClassName = `${baseArrowIconClassName} rotate-0`;
const arrowUpIconClassName = `${baseArrowIconClassName} -rotate-180`;

@Component({
    standalone: true,
    selector: 'pui-select-deep-style-component',
    styleUrls: ['./select.directive.css'],
    template: '',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiSelectDeepStyleComponent {
    @HostBinding('attr.aria-hidden')
    ariaHidden = 'true';
}

@Directive({
    standalone: true,
    selector: 'ng-select[puiInput]',
    providers: [DestroyService],
})
export class PuiSelectDirective implements OnInit, AfterViewInit {
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _viewContainerRef = inject(ViewContainerRef);
    private _ngControl = inject(NgControl, { self: true });
    private _ngSelectComponent = inject(NgSelectComponent, { self: true });
    private _formFieldService = inject(FormFieldService);
    private _destroy$ = inject(DestroyService);
    private _cdr = inject(ChangeDetectorRef);
    private _translate = inject(TranslateService);
    private readonly _config = inject<FormConfig>(FORM_CONFIG, { optional: true });

    @HostListener('blur')
    onBlur() {
        this._formFieldService.markAsTouched();
    }

    @HostListener('open')
    onOpen() {
        if (!this.useSearchIconIfSearchable() || !readNgSelectProp(this._ngSelectComponent, 'searchable')) {
            this._formFieldService.updateIcon({ className: arrowUpIconClassName });
        }
    }

    @HostListener('close')
    onClose() {
        if (!this.useSearchIconIfSearchable() || !readNgSelectProp(this._ngSelectComponent, 'searchable')) {
            this._formFieldService.updateIcon({ className: arrowDownIconClassName });
        }
    }

    readonly loading = input<boolean>();

    readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

    readonly placeholder = input<string>();

    readonly useSearchIconIfSearchable = input<boolean>(this._config?.useSearchIconIfSelectSearchable ?? false);

    private _forwardedLoading: boolean | undefined;
    private _forwardedPlaceholder: string | undefined;

    constructor() {
        effect(() => this._forwardInputs());
    }

    ngOnInit() {
        // Forward bound values synchronously (as the former setter inputs did); the effect keeps them in sync afterwards.
        this._forwardInputs();

        this._viewContainerRef.createComponent(PuiSelectDeepStyleComponent);

        this._formFieldService.registerNgControl(
            this._ngControl,
            readNgSelectProp<ElementRef<HTMLInputElement> | undefined>(this._ngSelectComponent, 'searchInput')
                ?.nativeElement ?? this._elementRef.nativeElement,
        );
        this._formFieldService.setReadonlyValueFunction(() => this.getReadOnlyValue());

        const _subId$ = this._formFieldService.id$.pipe(takeUntil(this._destroy$)).subscribe((id) => {
            writeNgSelectProp(this._ngSelectComponent, 'labelForId', id);
            const input = this.ngSelectInputElement();
            if (!input) return;
            setAttr('autocomplete', 'off', input);

            const ariaDescribedByError = `${id}-error`;
            const ariaDescribedByCustom = `${id}-description`;

            const ids = [this.ariaDescribedby(), ariaDescribedByError, ariaDescribedByCustom].filter(Boolean).join(' ');
            setAttr('aria-describedby', ids, input);
        });
        const _subRequired$ = this._formFieldService.isRequired$
            .pipe(takeUntil(this._destroy$))
            .subscribe((isRequired) => {
                const input = this.ngSelectInputElement();
                if (input) {
                    setAttr('required', isRequired, input);
                }
            });
        const _subLoading$ = this._formFieldService.loading$
            .pipe(takeUntil(this._destroy$))
            .subscribe((loading) => setHostClassNames({ 'pui-loading': loading }, this._elementRef));
        const _subInvalid$ = this._formFieldService.displayAsInvalid$
            .pipe(takeUntil(this._destroy$))
            .subscribe((displayAsInvalid) =>
                setHostClassNames({ 'pui-hide-invalid': !displayAsInvalid }, this._elementRef),
            );

        // Displays the label as placeholder, until focused, then switches to actual placeholder (if defined)
        const _subPlaceholder$ = this._formFieldService.placeholder$
            .pipe(takeUntil(this._destroy$))
            .subscribe((placeholder) => {
                writeNgSelectProp(this._ngSelectComponent, 'placeholder', placeholder);
                this._cdr.markForCheck();
            });

        if (!this._ngSelectComponent.selectedValues?.length) {
            // If there is an item with a `null` value, select it initially
            const nullItem = this._ngSelectComponent.itemsList.findItem(null);
            if (nullItem) {
                this._ngSelectComponent.select(nullItem);
            }
        }

        const _subReadonlyValue$ = this._formFieldService.readonlyValue$
            .pipe(takeUntil(this._destroy$))
            .subscribe((value) => {
                const input = this.ngSelectInputElement();
                if (!input) return;
                const label = input.labels?.[0]?.innerText;
                input.ariaLabel = label ? `${label} ${value}` : (value ?? '');
            });

        if (readNgSelectProp(this._ngSelectComponent, 'clearable')) {
            const _subValue$ = this._formFieldService.value$.pipe(takeUntil(this._destroy$)).subscribe((value) => {
                this._formFieldService.setClearable(isDefinedAndNotEmptyArray(value));
            });
        }

        const _subClear$ = this._formFieldService.clear$
            .pipe(takeUntil(this._destroy$))
            .subscribe(() => this._ngSelectComponent.handleClearClick());
    }

    ngAfterViewInit() {
        // This need to be done after view init, because the select-view-source directive set searchable at on init
        this._formFieldService.setIcon({
            component:
                this.useSearchIconIfSearchable() && readNgSelectProp(this._ngSelectComponent, 'searchable')
                    ? PuiIconSearchComponent
                    : PuiIconArrowComponent,
            className:
                this.useSearchIconIfSearchable() && readNgSelectProp(this._ngSelectComponent, 'searchable')
                    ? ''
                    : arrowDownIconClassName,
        });

        if (readNgSelectProp(this._ngSelectComponent, 'searchable')) {
            this._formFieldService.setFocusedPlaceholder(this._translate.instant('Practices.Labels_Select_SearchText'));
        }
    }

    getReadOnlyValue() {
        // ngSelect usually only return the id as value
        // find the correspondig label and format a string
        let selectedValuesString = '';
        // get all labels of selected values
        const bindLabel = readNgSelectProp<string | undefined>(this._ngSelectComponent, 'bindLabel') ?? 'label';
        this._ngSelectComponent.selectedValues.forEach(
            (elem, index) => (selectedValuesString += (index > 0 ? ', ' : '') + (elem[bindLabel] || '')),
        );
        return selectedValuesString;
    }

    /** Only forwards values that were actually bound. */
    private _forwardInputs() {
        const loading = this.loading();
        if (loading !== undefined && loading !== this._forwardedLoading) {
            this._forwardedLoading = loading;
            this._formFieldService.setLoading(loading);
        }

        const placeholder = this.placeholder();
        if (placeholder !== undefined && placeholder !== this._forwardedPlaceholder) {
            this._forwardedPlaceholder = placeholder;
            this._formFieldService.setElementPlaceholder(placeholder);
        }
    }

    private ngSelectInputElement(): HTMLInputElement | null {
        return this._elementRef.nativeElement.querySelector('input');
    }
}
