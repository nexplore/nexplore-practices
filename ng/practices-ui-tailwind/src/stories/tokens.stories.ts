import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular';

interface TokenSwatch {
    name: string;
    bgClass: string;
    fgClass: string;
    cssVar: string;
}

const COLOR_PAIRS: TokenSwatch[] = [
    { name: 'background / foreground', bgClass: 'bg-background', fgClass: 'text-foreground', cssVar: '--background' },
    {
        name: 'surface / surface-foreground',
        bgClass: 'bg-surface',
        fgClass: 'text-surface-foreground',
        cssVar: '--surface',
    },
    {
        name: 'surface-subtle / foreground',
        bgClass: 'bg-surface-subtle',
        fgClass: 'text-foreground',
        cssVar: '--surface-subtle',
    },
    {
        name: 'surface-hover / surface-foreground',
        bgClass: 'bg-surface-hover',
        fgClass: 'text-surface-foreground',
        cssVar: '--surface-hover',
    },
    {
        name: 'surface-inverse / inverse-fg',
        bgClass: 'bg-surface-inverse',
        fgClass: 'text-surface-inverse-foreground',
        cssVar: '--surface-inverse',
    },
    {
        name: 'primary / primary-foreground',
        bgClass: 'bg-primary',
        fgClass: 'text-primary-foreground',
        cssVar: '--primary',
    },
    {
        name: 'primary-hover / primary-fg',
        bgClass: 'bg-primary-hover',
        fgClass: 'text-primary-foreground',
        cssVar: '--primary-hover',
    },
    {
        name: 'secondary / secondary-foreground',
        bgClass: 'bg-secondary',
        fgClass: 'text-secondary-foreground',
        cssVar: '--secondary',
    },
    {
        name: 'secondary-subtle / foreground',
        bgClass: 'bg-secondary-subtle',
        fgClass: 'text-foreground',
        cssVar: '--secondary-subtle',
    },
    {
        name: 'accent / accent-foreground',
        bgClass: 'bg-accent',
        fgClass: 'text-accent-foreground',
        cssVar: '--accent',
    },
    {
        name: 'accent-strong / accent-fg',
        bgClass: 'bg-accent-strong',
        fgClass: 'text-accent-foreground',
        cssVar: '--accent-strong',
    },
    {
        name: 'muted / muted-foreground',
        bgClass: 'bg-muted',
        fgClass: 'text-muted-foreground',
        cssVar: '--muted',
    },
    {
        name: 'destructive / destructive-fg',
        bgClass: 'bg-destructive',
        fgClass: 'text-destructive-foreground',
        cssVar: '--destructive',
    },
    {
        name: 'success / success-foreground',
        bgClass: 'bg-success',
        fgClass: 'text-success-foreground',
        cssVar: '--success',
    },
    {
        name: 'success-subtle / foreground',
        bgClass: 'bg-success-subtle',
        fgClass: 'text-surface-foreground',
        cssVar: '--success-subtle',
    },
    {
        name: 'button-primary / fg',
        bgClass: 'bg-button-primary',
        fgClass: 'text-button-primary-foreground',
        cssVar: '--button-primary',
    },
    {
        name: 'button-default / fg',
        bgClass: 'bg-button-default',
        fgClass: 'text-button-default-foreground',
        cssVar: '--button-default',
    },
];

const BORDER_TOKENS = [
    { name: 'border', cls: 'border-border' },
    { name: 'border-subtle', cls: 'border-border-subtle' },
    { name: 'border-muted', cls: 'border-border-muted' },
    { name: 'border-strong', cls: 'border-border-strong' },
    { name: 'input', cls: 'border-input' },
    { name: 'ring', cls: 'border-ring' },
];

const SHADOW_TOKENS = [
    { name: 'shadow-sidepane', cls: 'shadow-sidepane' },
    { name: 'shadow-sticky-header', cls: 'shadow-sticky-header' },
    { name: 'shadow-flyout', cls: 'shadow-flyout' },
];

const RADIUS_TOKENS = [
    { name: 'rounded-surface-sm', cls: 'rounded-surface-sm' },
    { name: 'rounded-surface-md', cls: 'rounded-surface-md' },
    { name: 'rounded-surface-lg', cls: 'rounded-surface-lg' },
    { name: 'rounded-button', cls: 'rounded-button' },
];

@Component({
    selector: 'pui-story-tokens',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="mb-4 flex gap-2">
            <button
                type="button"
                class="border-border bg-surface text-surface-foreground rounded-button border px-4 py-2 text-sm"
                (click)="mode.set('light')"
            >
                Light
            </button>
            <button
                type="button"
                class="border-border bg-surface text-surface-foreground rounded-button border px-4 py-2 text-sm"
                (click)="mode.set('dark')"
            >
                Dark
            </button>
            <button
                type="button"
                class="border-border bg-surface text-surface-foreground rounded-button border px-4 py-2 text-sm"
                (click)="mode.set('custom')"
            >
                Custom CSS Vars
            </button>
        </div>

        <div
            class="border-border bg-background text-foreground rounded-surface-md space-y-8 border p-6 transition-colors"
            [class.dark]="mode() === 'dark'"
            [style.--primary]="mode() === 'custom' ? '#2563eb' : null"
            [style.--primary-hover]="mode() === 'custom' ? '#1d4ed8' : null"
            [style.--primary-foreground]="mode() === 'custom' ? '#ffffff' : null"
            [style.--accent]="mode() === 'custom' ? '#eff6ff' : null"
            [style.--accent-strong]="mode() === 'custom' ? '#dbeafe' : null"
            [style.--ring]="mode() === 'custom' ? '#2563eb' : null"
            [style.--button-primary]="mode() === 'custom' ? '#2563eb' : null"
            [style.--button-primary-foreground]="mode() === 'custom' ? '#ffffff' : null"
            [style.--button-radius]="mode() === 'custom' ? '0.75rem' : null"
        >
            <section>
                <h3 class="mb-3 text-lg font-medium">Semantic & Component Color Pairs</h3>
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    @for (swatch of colorPairs; track swatch.name) {
                        <div
                            class="border-border rounded-surface-sm border p-3"
                            [class]="swatch.bgClass + ' ' + swatch.fgClass"
                        >
                            <div class="text-sm font-medium">{{ swatch.name }}</div>
                            <div class="text-2xs opacity-80">{{ swatch.cssVar }}</div>
                        </div>
                    }
                </div>
            </section>

            <section>
                <h3 class="mb-3 text-lg font-medium">Borders & Focus Ring</h3>
                <div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
                    @for (b of borderTokens; track b.name) {
                        <div
                            class="bg-surface text-surface-foreground rounded-surface-sm border-2 p-3 text-xs"
                            [class]="b.cls"
                        >
                            {{ b.name }}
                        </div>
                    }
                </div>
            </section>

            <section>
                <h3 class="mb-3 text-lg font-medium">Typography Scale</h3>
                <div class="border-border bg-surface rounded-surface-sm space-y-1 border p-4">
                    <div class="text-h2">Heading H2 (text-h2)</div>
                    <div class="text-h4">Heading H4 (text-h4)</div>
                    <div class="text-lead">Lead text (text-lead)</div>
                    <div class="text-base">Body text (text-base)</div>
                    <div class="text-sm">Small text (text-sm)</div>
                    <div class="text-xs">Extra small (text-xs)</div>
                    <div class="text-2xs">Micro label (text-2xs)</div>
                </div>
            </section>

            <section class="grid gap-6 sm:grid-cols-2">
                <div>
                    <h3 class="mb-3 text-lg font-medium">Radius</h3>
                    <div class="flex flex-wrap gap-3">
                        @for (r of radiusTokens; track r.name) {
                            <div
                                class="border-border-strong bg-accent text-accent-foreground border px-4 py-3 text-xs"
                                [class]="r.cls"
                            >
                                {{ r.name }}
                            </div>
                        }
                    </div>
                </div>
                <div>
                    <h3 class="mb-3 text-lg font-medium">Shadows</h3>
                    <div class="flex flex-wrap gap-4">
                        @for (s of shadowTokens; track s.name) {
                            <div
                                class="border-border bg-surface text-surface-foreground rounded-surface-sm border px-4 py-3 text-xs"
                                [class]="s.cls"
                            >
                                {{ s.name }}
                            </div>
                        }
                    </div>
                </div>
            </section>
        </div>
    `,
})
class PuiStoryTokensComponent {
    readonly mode = signal<'light' | 'dark' | 'custom'>('light');
    readonly colorPairs = COLOR_PAIRS;
    readonly borderTokens = BORDER_TOKENS;
    readonly shadowTokens = SHADOW_TOKENS;
    readonly radiusTokens = RADIUS_TOKENS;
}

const meta: Meta = {
    title: 'Design System/Tokens',
    component: PuiStoryTokensComponent,
    tags: ['autodocs'],
};

export default meta;

export const TokenOverview: StoryObj = {};
