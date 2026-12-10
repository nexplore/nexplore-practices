import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';

let nextUniqueId = 0;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-teaser',
    templateUrl: './teaser.component.html',
    imports: [PuiIconArrowComponent],
    hostDirectives: [
        {
            directive: PuiClickCommandDirective,
            inputs: ['puiClickCommand: clickCommand', 'commandOptions', 'commandArgs'],
        },
    ],
    host: { class: 'pui-teaser' },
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

    protected readonly isNavigatable = computed(() => !!this.teaserLink() || this.navigatable());

    protected readonly variantClass = computed(() => {
        switch (this.variant()) {
            case 'red':
                return 'bg-destructive hover:bg-destructive-hover text-destructive-foreground';
            case 'brand':
                return 'bg-primary hover:bg-primary-hover text-primary-foreground';
            case 'highlight-dark':
                return 'bg-accent-strong hover:bg-surface-hover text-accent-foreground';
            default:
                return 'bg-accent hover:bg-surface-hover text-accent-foreground';
        }
    });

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

        this.navigate.emit();
    }
}
