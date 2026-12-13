import { NgComponentOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PuiIconName } from './icon-names';
import { PuiComponentIconDefinition, PuiIconRegistry, PuiSpriteIconDefinition } from './icon-registry';
import { IconDirection, IconDirectionInput, IconSizeInput } from './icon.interface';
import { resolveIconRotation } from './util';

const DEFAULT_SPRITE_VIEWBOX = '0 0 24 24';
const UNSAFE_SVG_PATTERN = /<\s*script\b|javascript\s*:|\bon[a-z]+\s*=/i;
const SAFE_HREF_PATTERN = /^(#|\/|https?:\/\/)/i;

function escapeAttr(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildSpriteSvg(def: PuiSpriteIconDefinition): string | null {
    const href = def.href.trim();
    if (!href || !SAFE_HREF_PATTERN.test(href) || UNSAFE_SVG_PATTERN.test(href)) {
        return null;
    }
    const viewBox = escapeAttr(def.viewBox ?? DEFAULT_SPRITE_VIEWBOX);
    const safeHref = escapeAttr(href);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true" focusable="false"><use href="${safeHref}"></use></svg>`;
}

function validateSvgMarkup(raw: string): string | null {
    const trimmed = raw.trim();
    if (!/^<svg[\s>]/i.test(trimmed) || UNSAFE_SVG_PATTERN.test(trimmed)) {
        return null;
    }
    return trimmed;
}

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
        @if (svgHtml(); as html) {
            <span class="pui-icon__glyph" aria-hidden="true" [innerHTML]="html"></span>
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
    private readonly _sanitizer = inject(DomSanitizer);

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
        resolveIconRotation(this.direction(), this.baseDirection() ?? defaultDirectionForName(this.name())),
    );

    protected readonly svgHtml = computed<SafeHtml | null>(() => {
        const def = this.definition();
        if (!def) return null;
        if (def.kind === 'svg') {
            const safe = validateSvgMarkup(def.svg);
            return safe ? this._sanitizer.bypassSecurityTrustHtml(safe) : null;
        }
        if (def.kind === 'sprite') {
            const markup = buildSpriteSvg(def);
            return markup ? this._sanitizer.bypassSecurityTrustHtml(markup) : null;
        }
        return null;
    });

    protected readonly urlSrc = computed<string | null>(() => {
        const def = this.definition();
        return def?.kind === 'url' ? def.url : null;
    });

    protected readonly componentDef = computed<PuiComponentIconDefinition | null>(() => {
        const def = this.definition();
        return def?.kind === 'component' ? def : null;
    });

    constructor() {
        afterNextRender(() => {
            this.isReady.set(true);
        });
    }
}
