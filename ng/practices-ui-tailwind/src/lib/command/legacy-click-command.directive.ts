import {
    computed,
    Directive,
    effect,
    ElementRef,
    HostListener,
    inject,
    input,
    linkedSignal,
    OnInit,
    signal,
    untracked,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
    DestroyService,
    ILegacyCommand,
    LegacyCommand,
    LegacyCommandBase,
    LegacyCommandOptions,
    StatusService,
} from '@nexplore/practices-ui';
import { combineLatest, shareReplay, Subscription, takeUntil, tap } from 'rxjs';

import { setHostAttr } from '../util/utils';

/**
 * @internal @deprecated Use `PuiClickCommandDirective` instead
 */
@Directive({
    selector: '[puiLegacyClickCommand]',
    standalone: true,
    providers: [DestroyService],
})
export class PuiLegacyClickCommandDirective<TArgs, TResult> implements OnInit {
    @HostListener('click')
    onClick() {
        this.command?.trigger(this.currentCommandArgs() as TArgs);
    }

    @HostListener('keyup.enter')
    @HostListener('keyup.space')
    onKeyupEnter() {
        if (!this._elementRef.nativeElement.matches('a, button')) {
            // If it is not a button, manually trigger the command
            this.command?.trigger(this.currentCommandArgs() as TArgs);
        }
    }

    private _currentCommandSubscription: Subscription | null = null;

    readonly destroy$ = inject(DestroyService);
    private _status = inject(StatusService);
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /**
     * @deprecated
     *
     * Use `puiClickCommand` instead (from `@nexplore/practices-ng-commands`)
     **/
    readonly puiClickCommand = input<'' | ILegacyCommand<TArgs, TResult> | undefined>(undefined);

    /**
     * @deprecated
     *
     * Use `puiClickCommand` instead (from `@nexplore/practices-ng-commands`), or directly `clickCommand` on [puiButton] or [puiTeaser].
     **/
    readonly clickCommand = input<'' | ILegacyCommand<TArgs, TResult> | undefined>(undefined);

    readonly commandArgs = input<TArgs | undefined | null>(undefined);

    /**
     * Default options for the passed in command */
    readonly commandOptions = input<LegacyCommandOptions<TArgs> | undefined | null>(undefined);

    /** The command args currently in effect (bound via `commandArgs` or set programmatically). */
    readonly currentCommandArgs = linkedSignal<TArgs | undefined | null>(() => this.commandArgs());

    /** The command options currently in effect (bound via `commandOptions` or set programmatically). */
    readonly currentCommandOptions = linkedSignal<LegacyCommandOptions<TArgs> | undefined | null>(() =>
        this.commandOptions(),
    );

    private readonly _commandSource = signal<ILegacyCommand<TArgs, TResult> | null>(null);

    private readonly _command = computed<LegacyCommandBase<TArgs, TResult> | null>(() => {
        const source = this._commandSource();
        return source ? LegacyCommand.from(source, this.currentCommandOptions() ?? undefined) : null;
    });

    set command(v: ILegacyCommand<TArgs, TResult> | null) {
        this._commandSource.set(v);
    }

    get command(): LegacyCommandBase<TArgs, TResult> | null {
        return this._command();
    }

    readonly command$ = toObservable(this._command).pipe(
        tap((c) => this._registerCommand(c)), // Make sure the command is first registered in the directive
        shareReplay({ refCount: true, bufferSize: 1 }),
    );

    constructor() {
        // This check for empty string is needed to support the existing syntax that goes: `<element puiClickCommand [clickCommand]="command">`
        effect(() => {
            const v = this.puiClickCommand();
            if (v !== '' && v !== undefined) {
                untracked(() => (this.command = v));
            }
        });
        effect(() => {
            const v = this.clickCommand();
            if (v !== '' && v !== undefined) {
                untracked(() => (this.command = v));
            }
        });
    }

    private _registerCommand = (command: LegacyCommandBase<TArgs, TResult> | null) => {
        if (this._currentCommandSubscription) {
            this._currentCommandSubscription.unsubscribe();
        }

        if (command) {
            this._currentCommandSubscription = new Subscription();

            if (this._status) {
                this._currentCommandSubscription.add(this._status.subscribeToCommand(command));
            }

            this.addSubscription(
                combineLatest([command.canExecute$, command.busy$])
                    .pipe(takeUntil(this.destroy$))
                    .subscribe(([canExecute, busy]) => {
                        const disabled = busy || !canExecute;
                        setHostAttr('data-override-disabled', disabled, this._elementRef);
                        setHostAttr('disabled', disabled, this._elementRef);
                        setHostAttr('aria-disabled', disabled, this._elementRef);
                    }),
            );
        }
    };

    ngOnInit(): void {
        this.command$.pipe(takeUntil(this.destroy$)).subscribe();
    }

    addSubscription(sub: Subscription) {
        this._currentCommandSubscription?.add(sub);
    }
}
