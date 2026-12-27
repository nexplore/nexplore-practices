import { svgGlyph } from './svg-glyph';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { KTBE_ICONS, provideKtbeIcons } from '@nexplore/practices-ui-tailwind/icons-ktbe';
import { LUCIDE_ICONS, provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { providePracticesTailwind } from '../../foundation';
import { PUI_ICON_NAMES, PuiIconName } from './icon-names';
import { provideIconResolver, provideIcons, PuiIconRegistry } from './icon-registry';
import { PuiIconComponent } from './icon.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const CUSTOM_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
const SUBTREE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5"/></svg>';

@Component({
    selector: 'test-custom-glyph',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<span class="custom-glyph">{{ glyph() }}</span>`,
})
class CustomGlyphComponent {
    readonly glyph = input('★');
}

describe('Pluggable icons (PuiIconRegistry & PuiIconComponent)', () => {
    describe('built-in icon packs', () => {
        it('LUCIDE_ICONS covers every built-in semantic icon name with currentColor SVGs', () => {
            for (const name of PUI_ICON_NAMES) {
                const svg = LUCIDE_ICONS[name];
                expect(svg).toBeDefined();
                expect(svg.startsWith('<svg')).toBe(true);
                expect(svg).toContain('currentColor');
            }
        });

        it('KTBE_ICONS covers every built-in semantic icon name with currentColor SVGs', () => {
            for (const name of PUI_ICON_NAMES) {
                const svg = KTBE_ICONS[name];
                expect(svg).toBeDefined();
                expect(svg.startsWith('<svg')).toBe(true);
                expect(svg).toContain('currentColor');
            }
        });
    });

    describe('resolver chain & overrides', () => {
        it('returns null gracefully when no icon pack is provided', () => {
            TestBed.configureTestingModule({});
            const registry = TestBed.inject(PuiIconRegistry);
            expect(registry.resolve('search')).toBeNull();
        });

        it('resolves in reverse registration order with fallback to earlier providers', () => {
            TestBed.configureTestingModule({
                providers: [
                    provideLucideIcons(),
                    provideIcons({ search: CUSTOM_SVG }),
                    provideIconResolver((name) => (name === 'brand-mark' ? SUBTREE_SVG : null)),
                ],
            });

            const registry = TestBed.inject(PuiIconRegistry);
            expect(registry.resolve('search')).toEqual({ kind: 'svg', svg: CUSTOM_SVG });
            expect(registry.resolve('brand-mark')).toEqual({ kind: 'svg', svg: SUBTREE_SVG });
            expect(registry.resolve('close')).toEqual({ kind: 'svg', svg: LUCIDE_ICONS.close });
        });

        it('supports composing packs and overrides through providePracticesTailwind({ icons })', () => {
            TestBed.configureTestingModule({
                providers: [
                    providePracticesTailwind({
                        icons: [provideLucideIcons(), { search: CUSTOM_SVG }],
                    }),
                ],
            });

            const registry = TestBed.inject(PuiIconRegistry);
            expect(registry.resolve('search')).toEqual({ kind: 'svg', svg: CUSTOM_SVG });
            expect(registry.resolve('home')).toEqual({ kind: 'svg', svg: LUCIDE_ICONS.home });
        });

        it('overrides icons per subtree via element injector while falling back to parent injector', async () => {
            @Component({
                selector: 'test-subtree',
                imports: [PuiIconComponent],
                providers: [provideIcons({ search: SUBTREE_SVG })],
                template: `
                    <pui-icon id="sub-search" name="search" />
                    <pui-icon id="sub-close" name="close" />
                `,
            })
            class SubtreeComponent {}

            @Component({
                selector: 'test-ktbe-subtree',
                imports: [PuiIconComponent],
                providers: [provideKtbeIcons()],
                template: `<pui-icon id="ktbe-home" name="home" />`,
            })
            class KtbeSubtreeComponent {}

            @Component({
                imports: [PuiIconComponent, SubtreeComponent, KtbeSubtreeComponent],
                template: `
                    <pui-icon id="root-search" name="search" />
                    <test-subtree />
                    <test-ktbe-subtree />
                `,
            })
            class HostComponent {}

            TestBed.configureTestingModule({
                providers: [provideLucideIcons()],
            });

            const fixture = TestBed.createComponent(HostComponent);
            await fixture.whenStable();

            const rootSearch = fixture.nativeElement.querySelector('#root-search svg') as SVGElement;
            const subSearch = fixture.nativeElement.querySelector('#sub-search svg') as SVGElement;
            const subClose = fixture.nativeElement.querySelector('#sub-close svg') as SVGElement;
            const ktbeHome = fixture.nativeElement.querySelector('#ktbe-home svg') as SVGElement;

            expect(rootSearch.getAttribute('viewBox')).toBe('0 0 24 24');
            expect(subSearch.getAttribute('viewBox')).toBe('0 0 12 12');
            // Falls back to root Lucide pack for non-overridden icons
            expect(subClose.getAttribute('viewBox')).toBe('0 0 24 24');
            // Subtree swapped to KTBE pack (viewBox 0 0 20 20)
            expect(ktbeHome.getAttribute('viewBox')).toBe('0 0 20 20');
        });
    });

    describe('rendering all definition kinds', () => {
        it('renders svg, sprite, url, and component definitions and rejects unsafe SVG strings', async () => {
            @Component({
                imports: [PuiIconComponent],
                template: `
                    <pui-icon id="svg" name="svg-icon" />
                    <pui-icon id="sprite" name="sprite-icon" />
                    <pui-icon id="url" name="url-icon" />
                    <pui-icon id="comp" name="comp-icon" />
                    <pui-icon id="unsafe" name="unsafe-icon" />
                `,
            })
            class HostComponent {}

            TestBed.configureTestingModule({
                providers: [
                    provideIcons({
                        'svg-icon': CUSTOM_SVG,
                        'sprite-icon': { kind: 'sprite', href: '/assets/icons.svg#bolt', viewBox: '0 0 20 20' },
                        'url-icon': { kind: 'url', url: '/assets/star.svg' },
                        'comp-icon': { kind: 'component', component: CustomGlyphComponent, inputs: { glyph: '◆' } },
                        'unsafe-icon': '<svg onload="alert(1)"><script>alert(1)</script></svg>',
                    }),
                ],
            });

            const fixture = TestBed.createComponent(HostComponent);
            await fixture.whenStable();

            const svgEl = fixture.nativeElement.querySelector('#svg svg') as SVGElement | null;
            expect(svgEl?.getAttribute('viewBox')).toBe('0 0 10 10');

            const spriteSvg = fixture.nativeElement.querySelector('#sprite svg') as SVGElement | null;
            const spriteUse = fixture.nativeElement.querySelector('#sprite use') as SVGUseElement | null;
            expect(spriteSvg?.getAttribute('viewBox')).toBe('0 0 20 20');
            expect(spriteUse?.getAttribute('href')).toBe('/assets/icons.svg#bolt');

            const imgEl = fixture.nativeElement.querySelector('#url img') as HTMLImageElement | null;
            expect(imgEl?.getAttribute('src')).toBe('/assets/star.svg');
            expect(imgEl?.getAttribute('alt')).toBe('');
            expect(imgEl?.getAttribute('aria-hidden')).toBe('true');

            const compEl = fixture.nativeElement.querySelector('#comp .custom-glyph') as HTMLElement | null;
            expect(compEl?.textContent?.trim()).toBe('◆');

            expect(fixture.nativeElement.querySelector('#unsafe svg')).toBeNull();
        });
    });

    describe('accessibility, size, and direction', () => {
        it('sets aria-hidden="true" by default and switches to role="img" with aria-label when label is set', async () => {
            @Component({
                imports: [PuiIconComponent],
                template: `<pui-icon [name]="name()" [label]="label()" [size]="size()" [direction]="direction()" />`,
            })
            class HostComponent {
                readonly name = signal<PuiIconName>('chevron-down');
                readonly label = signal<string | undefined>(undefined);
                readonly size = signal<'s' | undefined>(undefined);
                readonly direction = signal<'up' | 'down' | undefined>(undefined);
            }

            TestBed.configureTestingModule({
                providers: [provideLucideIcons()],
            });

            const fixture = TestBed.createComponent(HostComponent);
            await fixture.whenStable();

            const host = fixture.nativeElement.querySelector('pui-icon') as HTMLElement;
            expect(host.classList.contains('pui-icon')).toBe(true);
            expect(host.getAttribute('aria-hidden')).toBe('true');
            expect(host.getAttribute('role')).toBeNull();
            expect(host.getAttribute('aria-label')).toBeNull();
            expect(host.getAttribute('data-icon')).toBe('chevron-down');

            fixture.componentInstance.label.set('Expand section');
            fixture.componentInstance.size.set('s');
            fixture.componentInstance.direction.set('up');
            await fixture.whenStable();

            expect(host.getAttribute('aria-hidden')).toBeNull();
            expect(host.getAttribute('role')).toBe('img');
            expect(host.getAttribute('aria-label')).toBe('Expand section');
            expect(host.getAttribute('data-size')).toBe('s');
            expect(host.getAttribute('data-rotation')).toBe('180');
        });
    });
});

it('renders the geometry of every shipped glyph and rejects active content, CSS references and foreign elements', () => {
    for (const svg of [...Object.values(LUCIDE_ICONS), ...Object.values(KTBE_ICONS)]) {
        expect(svgGlyph(document, { kind: 'svg', svg })?.childElementCount).toBeGreaterThan(0);
    }
    for (const svg of [
        '<svg><foreignObject/></svg>',
        '<svg><path onload="x"/></svg>',
        '<svg><path fill="url(https://example.org/paint)"/></svg>',
        '<svg><animate attributeName="href" values="a;b"/></svg>',
        '<svg><image href="/private"/></svg>',
    ]) {
        expect(svgGlyph(document, { kind: 'svg', svg })).toBeUndefined();
    }
    expect(svgGlyph(document, { kind: 'sprite', href: 'javascript:alert(1)' })).toBeUndefined();
});
