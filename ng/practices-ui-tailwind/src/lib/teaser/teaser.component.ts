import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, forwardRef, inject, input, output } from '@angular/core';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { PuiMigratingClickCommandHostDirective } from '../command/migrating-click-command-host.directive';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

let nextUniqueId = 0;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-teaser',
    templateUrl: './teaser.component.html',
    imports: [PuiIconArrowComponent, NgClass],
    hostDirectives: [
        {
            directive: forwardRef(() => PuiMigratingClickCommandHostDirective),
            inputs: ['clickCommand', 'commandOptions', 'commandArgs'],
        },
    ],
})
export class PuiTeaserComponent {
    private readonly _router = inject(Router, { optional: true });
    private readonly _activatedRoute = inject(ActivatedRoute, { optional: true });

    readonly title = input('');

    readonly titleLevel = input('5');

    readonly subtitle = input('');

    readonly subtitleLevel = input('6');

    readonly teaserLink = input<string | string[] | null>(null); // TODO: Refactor html to use a/button depending on type (for accessibility reasons)

    readonly navigatable = input(false);

    readonly navigate = output<void>();

    readonly variant = input<'highlight' | 'highlight-dark' | 'red' | 'brand'>('highlight');

    readonly navigationExtras = input<NavigationExtras | null>(null);

    readonly id = input<string>((nextUniqueId++).toString());

    onNavigate() {
        const teaserLink = this.teaserLink();
        if (teaserLink && this._router) {
            this._router
                .navigate(
                    Array.isArray(teaserLink) ? teaserLink : [teaserLink],
                    (this.navigationExtras() as NavigationExtras) ?? { relativeTo: this._activatedRoute ?? undefined },
                )
                .catch(() => void 0);
        }

        this.navigate?.emit();
    }
}
