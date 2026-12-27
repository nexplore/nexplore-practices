import { NgComponentOutlet } from '@angular/common';
import {
    afterNextRender,
    afterRenderEffect,
    ElementRef,
    viewChild,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    signal,
} from '@angular/core';
import { svgGlyph } from './svg-glyph';
import { PuiIconName } from './icon-names';
import { PuiComponentIconDefinition, PuiIconRegistry } from './icon-registry';
import { IconDirection, IconDirectionInput, IconSizeInput } from './icon.interface';
import { resolveIconRotation } from './util';

function defaultDirectionForName(name: PuiIconName): IconDirectionInput {
    if (name.endsWith('-right')) return IconDirection.RIGHT;
    if (name.endsWith('-left')) return IconDirection.LEFT;
    if (name.endsWith('-up')) return IconDirection.UP;
    return IconDirection.DOWN;
}

/**
 * Renders a semantic icon resolved from `PuiIconRegistry`.
 *
 * Decorative by default (`aria-hidden="true"`). Pass `[label]` for meaningful icons so assistive
 * technologies announce it with `role="img"` and `aria-label`.
 *
 * Supports all four resolver definition kinds: raw SVG string, SVG sprite `<use>`, URL (`<img>`),
 * and standalone Angular component.
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-icon',
    imports: [NgComponentOutlet],
    host: {
        class: 'pui-icon',
        '[attr.data-icon]': 'name()',
        '[attr.data-size]': 'size() ?? null',
        '[attr.data-rotation]': 'rotation()',
        '[attr.data-ready]': "isReady() ? 'true' : null",
        '[attr.role]': "label() ? 'img' : null",
        '[attr.aria-label]': 'label() ?? null',
        '[attr.aria-hidden]': "label() ? null : 'true'",
    },
    template: `
        @if (definition()?.kind === 'svg' || definition()?.kind === 'sprite') {
            <span class="pui-icon__glyph" aria-hidden="true" #glyph></span>
        } @else if (urlSrc(); as src) {
            <img class="pui-icon__img" [src]="src" alt="" aria-hidden="true" />
        } @else if (componentDef(); as comp) {
            <span class="pui-icon__glyph" aria-hidden="true">
                <ng-container *ngComponentOutlet="comp.component; inputs: comp.inputs" />
            </span>
        }
    `,
})
export class PuiIconComponent {
    private readonly _registry = inject(PuiIconRegistry);
    private readonly glyph = viewChild<ElementRef<HTMLElement>>('glyph');

    /** Semantic icon name resolved via the active `PuiIconRegistry` chain. */
    readonly name = input.required<PuiIconName>();

    /**
     * Accessible label for meaningful icons. When omitted, the icon is treated as decorative (`aria-hidden="true"`).
     * When provided, sets `role="img"` and `aria-label` on the host.
     */
    readonly label = input<string | undefined>(undefined);

    /** Size token (`xxs`, `xs`, `s`, `m`, `l`, `fit`, or `none`). Omit for the default icon size. */
    readonly size = input<IconSizeInput | undefined>(undefined);

    /** Rotates directional icons relative to their natural orientation. */
    readonly direction = input<IconDirectionInput | null | undefined>(undefined);

    /** Overrides the base direction used to compute rotation when `direction` is set. */
    readonly baseDirection = input<IconDirectionInput | undefined>(undefined);

    protected readonly isReady = signal(false);

    protected readonly definition = computed(() => this._registry.resolve(this.name()));

    protected readonly rotation = computed(() =>
        resolveIconRotation(this.direction(), this.baseDirection() ?? defaultDirectionForName(this.name()))
    );

    protected readonly urlSrc = computed<string | null>(() => {
        const def = this.definition();
        return def?.kind === 'url' ? def.url : null;
    });

    protected readonly componentDef = computed<PuiComponentIconDefinition | null>(() => {
        const def = this.definition();
        return def?.kind === 'component' ? def : null;
    });

    constructor() {
        afterRenderEffect(() => {
            const host = this.glyph()?.nativeElement;
            const def = this.definition();
            if (!host || (def?.kind !== 'svg' && def?.kind !== 'sprite')) return;
            const svg = svgGlyph(host.ownerDocument, def);
            host.replaceChildren(...(svg ? [svg] : []));
        });
        afterNextRender(() => {
            this.isReady.set(true);
        });
    }
}
