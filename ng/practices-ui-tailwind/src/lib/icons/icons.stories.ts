import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { provideKtbeIcons } from '@nexplore/practices-ui-tailwind/icons-ktbe';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconEnumerationComponent } from './icon-enumeration.component';
import { PUI_ICON_NAMES, PuiBuiltInIconName } from './icon-names';
import { provideIcons } from './icon-registry';
import { PuiIconComponent } from './icon.component';
import { IconSize } from './icon.interface';

const GALLERY_TEMPLATE = `
    <div class="grid grid-cols-3 gap-4 sm:grid-cols-5 md:grid-cols-6">
        @for (name of iconNames; track name) {
            <div class="border-border bg-surface flex flex-col items-center gap-2 rounded-surface-sm border p-3 text-center">
                <pui-icon [name]="name" size="s" class="text-foreground" />
                <span class="text-muted-foreground text-xs font-mono">{{ name }}</span>
            </div>
        }
    </div>
`;

@Component({
    selector: 'pui-story-lucide-gallery',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    providers: [provideLucideIcons()],
    template: GALLERY_TEMPLATE,
})
class LucideGalleryStoryComponent {
    protected readonly iconNames = PUI_ICON_NAMES;
}

@Component({
    selector: 'pui-story-ktbe-gallery',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    providers: [provideKtbeIcons()],
    template: GALLERY_TEMPLATE,
})
class KtbeGalleryStoryComponent {
    protected readonly iconNames = PUI_ICON_NAMES;
}

const SAMPLE_ICONS: readonly PuiBuiltInIconName[] = [
    'search',
    'calendar',
    'chevron-down',
    'arrow-right',
    'sort-asc',
    'close',
    'menu',
    'home',
    'upload',
    'warning',
    'error',
    'success',
    'spinner',
];

const SAMPLE_STRIP_TEMPLATE = `
    <div class="border-border bg-surface flex flex-wrap items-center gap-4 rounded-surface-sm border p-4">
        @for (name of sampleIcons; track name) {
            <div class="flex flex-col items-center gap-1">
                <pui-icon [name]="name" size="s" class="text-foreground" />
                <span class="text-muted-foreground text-xs font-mono">{{ name }}</span>
            </div>
        }
    </div>
`;

@Component({
    selector: 'pui-story-pack-lucide',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    providers: [provideLucideIcons()],
    template: SAMPLE_STRIP_TEMPLATE,
})
class LucideStripStoryComponent {
    protected readonly sampleIcons = SAMPLE_ICONS;
}

@Component({
    selector: 'pui-story-pack-ktbe',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    providers: [provideKtbeIcons()],
    template: SAMPLE_STRIP_TEMPLATE,
})
class KtbeStripStoryComponent {
    protected readonly sampleIcons = SAMPLE_ICONS;
}

@Component({
    selector: 'pui-story-pack-custom',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    providers: [
        provideLucideIcons(),
        provideIcons({
            search: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle cx="11" cy="11" r="7"/><rect x="16" y="15" width="7" height="3" rx="1.5" transform="rotate(45 16 15)"/></svg>',
            home: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2 12h3v9h6v-6h2v6h6v-9h3L12 3Z"/></svg>',
        }),
    ],
    template: SAMPLE_STRIP_TEMPLATE,
})
class CustomOverrideStripStoryComponent {
    protected readonly sampleIcons = SAMPLE_ICONS;
}

@Component({
    selector: 'pui-story-runtime-pack-switcher',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiButtonDirective,
        LucideStripStoryComponent,
        KtbeStripStoryComponent,
        CustomOverrideStripStoryComponent,
    ],
    template: `
        <div class="flex flex-col gap-4">
            <div class="flex flex-wrap gap-2">
                <button
                    type="button"
                    puiButton
                    [variant]="pack() === 'lucide' ? 'primary' : 'secondary'"
                    (click)="pack.set('lucide')"
                >
                    Lucide (default)
                </button>
                <button
                    type="button"
                    puiButton
                    [variant]="pack() === 'ktbe' ? 'primary' : 'secondary'"
                    (click)="pack.set('ktbe')"
                >
                    KTBE
                </button>
                <button
                    type="button"
                    puiButton
                    [variant]="pack() === 'custom' ? 'primary' : 'secondary'"
                    (click)="pack.set('custom')"
                >
                    Lucide + Custom Override
                </button>
            </div>
            @switch (pack()) {
                @case ('lucide') {
                    <pui-story-pack-lucide />
                }
                @case ('ktbe') {
                    <pui-story-pack-ktbe />
                }
                @case ('custom') {
                    <pui-story-pack-custom />
                }
            }
        </div>
    `,
})
class RuntimePackSwitcherStoryComponent {
    protected readonly pack = signal<'lucide' | 'ktbe' | 'custom'>('lucide');
}

const meta: Meta = {
    title: 'PUI/icons',
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [
                PuiIconComponent,
                PuiIconEnumerationComponent,
                LucideGalleryStoryComponent,
                KtbeGalleryStoryComponent,
                RuntimePackSwitcherStoryComponent,
            ],
        }),
    ],
};

export default meta;

type Story = StoryObj;

export const LucidePackGallery: Story = {
    render: () => ({
        template: `<pui-story-lucide-gallery />`,
    }),
};

export const KtbePackGallery: Story = {
    render: () => ({
        template: `<pui-story-ktbe-gallery />`,
    }),
};

export const RuntimePackSwitch: Story = {
    render: () => ({
        template: `<pui-story-runtime-pack-switcher />`,
    }),
};

export const EnumerationBadge: Story = {
    render: () => ({
        props: { IconSize },
        template: `
            <div class="flex items-center gap-4">
                <pui-icon-enumeration color="highlight" [size]="IconSize.M">1</pui-icon-enumeration>
                <pui-icon-enumeration color="bgdark" [size]="IconSize.M">2</pui-icon-enumeration>
                <pui-icon-enumeration color="green" [size]="IconSize.M">3</pui-icon-enumeration>
                <pui-icon-enumeration color="red" [size]="IconSize.M">!</pui-icon-enumeration>
            </div>
        `,
    }),
};
