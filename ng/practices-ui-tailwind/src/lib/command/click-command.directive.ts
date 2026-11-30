import { Directive, effect, inject, input, untracked } from '@angular/core';
import { CombinedCommandInput } from '@nexplore/practices-ui';

import { PuiMigratingClickCommandHostDirective } from './migrating-click-command-host.directive';

/**
 * @deprecated Use `PuiClickCommandDirective` instead from `@nexplore/practices-ng-commands`
 */
@Directive({
    selector: '[puiClickCommand]',
    standalone: true,
    hostDirectives: [
        {
            directive: PuiMigratingClickCommandHostDirective,
            inputs: ['clickCommand', 'commandArgs', 'commandOptions'],
        },
    ],
})
export class PuiClickCommandDirective<TArgs, TResult, TCommandInput extends CombinedCommandInput<TArgs, TResult>> {
    private readonly _migratingClickCommandHostDirective = inject<
        PuiMigratingClickCommandHostDirective<TArgs, TResult, TCommandInput>
    >(PuiMigratingClickCommandHostDirective);

    readonly puiClickCommand = input<'' | TCommandInput | undefined>(undefined);

    constructor() {
        effect(() => {
            const v = this.puiClickCommand();
            if (v !== '' && v !== undefined) {
                untracked(() => this._migratingClickCommandHostDirective.setClickCommand(v));
            }
        });
    }
}
