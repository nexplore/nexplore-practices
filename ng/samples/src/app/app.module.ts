import { NgModule, inject } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { ClarityModule } from '@clr/angular';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { AppComponent } from './app.component';
import { APP_ROUTES } from './app.routes';
import { StatusAlertComponent } from './status-alert/status-alert.component';
import { translations } from './translations';

@NgModule({
    declarations: [AppComponent, StatusAlertComponent],
    imports: [BrowserModule, ClarityModule, RouterModule.forRoot(APP_ROUTES), BrowserAnimationsModule],
    providers: [provideTranslateService()],
    bootstrap: [AppComponent],
})
export class AppModule {
    private translateService = inject(TranslateService);

    constructor() {
        // Completes when the translations are loaded; the root module lives as long as the application.
        // eslint-disable-next-line rxjs/no-ignored-subscription -- see above
        this.translateService.use('en').subscribe();
        this.translateService.setTranslation('en', translations);
    }
}
