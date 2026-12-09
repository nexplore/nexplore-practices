import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { translations } from './translations';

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
        const translateService = inject(TranslateService);

        translateService.setDefaultLang('de-CH');
        translateService.use('de').subscribe();
        translateService.setTranslation('de', translations);

        document.querySelectorAll('html, body').forEach((el: HTMLElement) => (el.style.height = '100%'));
    }
}
