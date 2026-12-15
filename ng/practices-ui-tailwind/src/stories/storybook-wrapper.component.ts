import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-storybook-wrapper',
    template: `@if (storySection()) {
            <header class="story-title">
                <span>{{ storySection() === storyExample() ? 'Practices UI' : storySection() }}</span>
                <h1>{{ storyExample() }}</h1>
            </header>
        }
        <div class="story-stage"><ng-content /></div>`,
    host: { '[attr.data-section]': 'storySection() || null' },
    encapsulation: ViewEncapsulation.None,
    styleUrl: './storybook-wrapper.css',
})
export class StorybookWrapperComponent {
    readonly storySection = input('');
    readonly storyExample = input('');
}
