import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-storybook-wrapper',
    template: `<ng-content />`,
    encapsulation: ViewEncapsulation.None,
    styles: [
        `
            #storybook-root,
            storybook-root,
            pui-storybook-wrapper {
                display: block;
                height: 100%;
                width: 100%;
            }

            pui-storybook-wrapper {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                font-family: 'Roboto';
            }
        `,
    ],
})
export class StorybookWrapperComponent {
    constructor() {
        document.querySelectorAll('html, body').forEach((el: HTMLElement) => (el.style.height = '100%'));
    }
}
