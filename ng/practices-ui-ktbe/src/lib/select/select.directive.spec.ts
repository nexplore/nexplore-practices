import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { providePractices } from '@nexplore/practices-ui';
import { NgSelectComponent, NgSelectModule } from '@ng-select/ng-select';
import { provideTranslateService } from '@ngx-translate/core';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PuibeFormFieldComponent } from '../form-field/form-field.component';
import { PuibeLabelDirective } from '../form-field/label.directive';
import { PuibeSelectDirective } from './select.directive';

@Component({
    imports: [ReactiveFormsModule, NgSelectModule, PuibeFormFieldComponent, PuibeLabelDirective, PuibeSelectDirective],
    template: `
        <puibe-form-field [formGroup]="formGroup">
            <label puibeLabel>Food</label>
            <ng-select
                puibeInput
                [items]="items"
                [panelClass]="panelClass"
                [loading]="loading"
                formControlName="value"
            ></ng-select>
        </puibe-form-field>
    `,
})
class HostComponent {
    readonly ngSelect = viewChild.required(NgSelectComponent);
    items = ['Pizza', 'Pasta'];
    panelClass: unknown = { 'my-panel': true };
    loading = false;
    formGroup = new FormGroup({ value: new FormControl<string | null>(null, Validators.required) });
}

describe('PuibeSelectDirective', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideTranslateService(), provideNoopAnimations(), providePractices()],
        });
    });

    async function render() {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture;
    }

    const panelClasses = (host: HostComponent) => host.ngSelect().panelClasses().split(' ').filter(Boolean).sort();

    it('keeps the panelClass of the application, also as object', async () => {
        const fixture = await render();

        expect(panelClasses(fixture.componentInstance)).toContain('my-panel');
        expect(panelClasses(fixture.componentInstance).join(' ')).not.toContain('object');
    });

    it('follows changes of a bound panelClass', async () => {
        const fixture = await render();

        fixture.componentInstance.panelClass = 'other-panel';
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(panelClasses(fixture.componentInstance)).toContain('other-panel');
        expect(panelClasses(fixture.componentInstance)).not.toContain('my-panel');
    });

    it('adds the invalid state to the panel when the select is displayed as invalid', async () => {
        const fixture = await render();
        fixture.componentInstance.formGroup.controls.value.setValue('Pizza');
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(panelClasses(fixture.componentInstance)).not.toContain('puibe-display-invalid');

        fixture.componentInstance.formGroup.controls.value.setValue(null);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(panelClasses(fixture.componentInstance)).toEqual(
            expect.arrayContaining(['my-panel', 'puibe-display-invalid'])
        );
    });

    it('adds the loading state to the panel', async () => {
        const fixture = await render();
        expect(panelClasses(fixture.componentInstance)).not.toContain('puibe-loading');

        fixture.componentInstance.loading = true;
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(panelClasses(fixture.componentInstance)).toContain('puibe-loading');
    });

    // ng-select 21 (still allowed as peer dependency) renders the panel inside the ng-select and copies no host classes
    // to it. The styles are not applied in Jest, so the rules are checked in the stylesheet.
    describe('styles for a panel inside the ng-select (ng-select 21)', () => {
        const css = readFileSync(join(__dirname, 'select.directive.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '');
        const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({
            selectors: selectors.split(',').map((s) => s.trim()),
            body,
        }));
        const selectorsOf = (declaration: string) =>
            rules.filter((rule) => rule.body.includes(declaration)).flatMap((rule) => rule.selectors);

        it('marks the panel as invalid', () => {
            expect(selectorsOf('border-red')).toEqual(
                expect.arrayContaining([
                    '.ng-dropdown-panel.puibe-display-invalid',
                    '.ng-select.puibe-display-invalid .ng-dropdown-panel',
                ])
            );
        });

        it('marks the panel as loading', () => {
            expect(selectorsOf('animate-pulse')).toEqual(
                expect.arrayContaining([
                    '.ng-dropdown-panel.puibe-loading .ng-dropdown-panel-items',
                    '.ng-select.puibe-loading .ng-dropdown-panel .ng-dropdown-panel-items',
                ])
            );
        });
    });
});
