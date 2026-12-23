import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    ElementRef,
    inject,
    input,
    OnInit,
    signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DestroyService } from '@nexplore/practices-ui';
import { Observable, shareReplay, takeUntil } from 'rxjs';
import { combineLatestWith } from 'rxjs/operators';
import { setHostAttr, setHostClassNames } from '../util/utils';
import { FormFieldService } from './form-field.service';

const className =
    'z-20 text-very-small absolute bottom-full top-auto left-6 bg-white rounded-lg px-1 py-0.5 transition-all duration-200 ease-out';
const invalidClassName = 'text-red';
const visibleClassName = 'translate-y-2 opacity-100';
const hiddenClassName = 'translate-y-7 opacity-0';

@Directive({
    standalone: true,
    selector: 'label[puibeLabel]',
    providers: [DestroyService],
    host: { class: className },
})
export class PuibeLabelDirective implements OnInit {
    private readonly _elementRef = inject(ElementRef<HTMLLabelElement>);
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _destroy$ = inject(DestroyService);

    public readonly alwaysVisibleSignal = input(false, { alias: 'alwaysVisible', transform: booleanAttribute });

    private readonly _heightSignal = signal(0);
    public readonly heightSignal = this._heightSignal.asReadonly();

    private readonly _labelTextSignal = signal('');
    public readonly labelTextSignal = this._labelTextSignal.asReadonly();

    private readonly _rightBoundarySignal = signal<number | null>(null);

    private readonly _shouldShowAboveFieldSignal = signal(false);

    /** Some controls (e.g. the file input) show their own text in the field and require the label to be always visible. */
    private readonly _alwaysVisibleRequiredByControlSignal = toSignal(this._formFieldService.labelAlwaysVisible$, {
        initialValue: false,
    });

    /** Visible because of the `alwaysVisible` input or because the control requires it. */
    private readonly _effectiveAlwaysVisibleSignal = computed(
        () => this.alwaysVisibleSignal() || this._alwaysVisibleRequiredByControlSignal()
    );

    private readonly _effectiveAlwaysVisible$ = toObservable(this._effectiveAlwaysVisibleSignal);

    constructor() {
        effect(() => {
            const boundary = this._rightBoundarySignal();
            const el = this._elementRef.nativeElement;
            el.style.maxWidth = boundary == null ? '' : `${Math.max(0, boundary - el.offsetLeft)}px`;
        });

        effect(() => {
            const hidden = !this._shouldShowAboveFieldSignal() && !this._effectiveAlwaysVisibleSignal();
            setHostClassNames({ [hiddenClassName]: hidden, [visibleClassName]: !hidden }, this._elementRef);
        });
    }

    public ngOnInit() {
        this._formFieldService.id$
            .pipe(takeUntil(this._destroy$))
            .subscribe((id) => setHostAttr('for', id, this._elementRef));

        this._formFieldService.displayAsInvalid$
            .pipe(takeUntil(this._destroy$))
            .subscribe((displayAsInvalid) =>
                setHostClassNames({ [invalidClassName]: displayAsInvalid }, this._elementRef)
            );

        const labelText$ = this._getLabelText$().pipe(shareReplay({ refCount: true, bufferSize: 1 }));

        labelText$.pipe(takeUntil(this._destroy$)).subscribe((labelText) => this._labelTextSignal.set(labelText));

        labelText$
            .pipe(combineLatestWith(this._effectiveAlwaysVisible$), takeUntil(this._destroy$))
            .subscribe(([labelText, alwaysVisible]) => {
                if (!alwaysVisible) {
                    this._formFieldService.setLabelAsPlaceholder(labelText);
                } else {
                    this._formFieldService.setLabelAsPlaceholder(null);
                }
            });

        this._observeHeight();
    }

    public setRightBoundary(rightBoundaryPx: number | null): void {
        this._rightBoundarySignal.set(rightBoundaryPx);
    }

    public setShouldShowAboveField(value: boolean): void {
        this._shouldShowAboveFieldSignal.set(value);
    }

    /**
     * @deprecated Use {@link labelTextSignal} instead. Kept for backwards compatibility.
     */
    public getLabel(): string {
        return this._elementRef.nativeElement.innerText;
    }

    private _observeHeight() {
        const el = this._elementRef.nativeElement;

        const update = () => this._heightSignal.set(el.offsetHeight);
        update();

        const observer = new ResizeObserver(update);
        observer.observe(el);

        // eslint-disable-next-line rxjs/no-ignored-subscription -- the destroy notifier completes when the directive is destroyed
        this._destroy$.subscribe(() => observer.disconnect());
    }

    private _getLabelText$() {
        return new Observable<string>((subscriber) => {
            const observer = new MutationObserver(() => {
                subscriber.next(this._elementRef.nativeElement.innerText);
            });

            // Observe both child list and character data, to be sure the change gets triggered (see https://www.quirksmode.org/dom/events/tests/mutation.html)
            observer.observe(this._elementRef.nativeElement, { childList: true, characterData: true, subtree: true });

            subscriber.next(this._elementRef.nativeElement.innerText);

            return () => {
                observer.disconnect();
            };
        });
    }
}
