import { ChangeDetectionStrategy, Component, Directive, input } from '@angular/core';

export type PuiCardVariant = 'default' | 'subtle' | 'outline' | 'interactive';

/** Header region of a `pui-card` (use on `<header>` or `<div>`). */
@Directive({
    selector: '[puiCardHeader]',
    host: { class: 'pui-card-header' },
})
export class PuiCardHeaderDirective {}

/** Title element inside a `pui-card` header (use on `<h2>`, `<h3>`, etc.). */
@Directive({
    selector: '[puiCardTitle]',
    host: { class: 'pui-card-title' },
})
export class PuiCardTitleDirective {}

/** Supporting subtitle/description inside a `pui-card` header. */
@Directive({
    selector: '[puiCardDescription]',
    host: { class: 'pui-card-description' },
})
export class PuiCardDescriptionDirective {}

/** Trailing action slot inside a `pui-card` header. */
@Directive({
    selector: '[puiCardAction]',
    host: { class: 'pui-card-action' },
})
export class PuiCardActionDirective {}

/** Main body region of a `pui-card`. */
@Directive({
    selector: '[puiCardContent]',
    host: { class: 'pui-card-content' },
})
export class PuiCardContentDirective {}

/** Footer region of a `pui-card` (use on `<footer>` or `<div>`). */
@Directive({
    selector: '[puiCardFooter]',
    host: { class: 'pui-card-footer' },
})
export class PuiCardFooterDirective {}

/**
 * Generic composable surface container using semantic surface, border, and density tokens.
 *
 * ```html
 * <pui-card>
 *     <header puiCardHeader>
 *         <h3 puiCardTitle>Project</h3>
 *         <p puiCardDescription>Summary details</p>
 *     </header>
 *     <div puiCardContent>Body content</div>
 *     <footer puiCardFooter>Actions</footer>
 * </pui-card>
 * ```
 */
@Component({
    selector: 'pui-card',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<ng-content />`,
    host: {
        class: 'pui-card',
        '[attr.data-variant]': 'variant()',
    },
})
export class PuiCardComponent {
    readonly variant = input<PuiCardVariant>('default');
}

export const PUI_CARD = [
    PuiCardComponent,
    PuiCardHeaderDirective,
    PuiCardTitleDirective,
    PuiCardDescriptionDirective,
    PuiCardActionDirective,
    PuiCardContentDirective,
    PuiCardFooterDirective,
] as const;
