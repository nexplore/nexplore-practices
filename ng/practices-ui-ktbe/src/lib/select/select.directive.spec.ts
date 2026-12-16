import { readFileSync } from 'fs';
import { join } from 'path';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgSelectComponent } from '@ng-select/ng-select';
import { TranslateModule } from '@ngx-translate/core';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeSelectDirective } from './select.directive';

@Component({
    standalone: true,
    imports: [NgSelectComponent, PuibeSelectDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<ng-select puibeInput [items]="items" [formControl]="control" [loading]="loading"></ng-select>`,
})
class TestHostComponent {
    items = ['A', 'B'];
    control = new FormControl<string | null>(null, Validators.required);
    loading = false;
}

describe('PuibeSelectDirective', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] });
    });

    async function setup() {
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const ngSelect = fixture.debugElement.children[0].componentInstance as NgSelectComponent;
        const openPanel = async () => {
            await fixture.whenStable();
            fixture.detectChanges();
            ngSelect.open();
            fixture.detectChanges();
            // ng-select copies the host classes to the panel after rendering
            fixture.detectChanges();
            return document.querySelector('.cdk-overlay-container ng-dropdown-panel') as HTMLElement;
        };
        return { fixture, host: fixture.nativeElement.querySelector('ng-select') as HTMLElement, openPanel };
    }

    afterEach(() => document.querySelector('.cdk-overlay-container')?.remove());

    it('marks the panel in the overlay as invalid when the select is displayed as invalid', async () => {
        const { fixture, host, openPanel } = await setup();
        fixture.componentInstance.control.markAsTouched();
        fixture.detectChanges();

        const panel = await openPanel();

        expect(host.classList).toContain('puibe-invalid');
        expect(panel).not.toBeNull();
        expect(panel.classList).toContain('puibe-invalid');
    });

    it('does not mark the panel as invalid for a valid select', async () => {
        const { fixture, host, openPanel } = await setup();
        fixture.componentInstance.control.setValue('A');
        fixture.detectChanges();

        const panel = await openPanel();

        expect(host.classList).not.toContain('puibe-invalid');
        expect(panel.classList).not.toContain('puibe-invalid');
    });

    it('marks the panel in the overlay as loading', async () => {
        const { fixture, openPanel } = await setup();
        fixture.componentInstance.loading = true;
        fixture.detectChanges();

        const panel = await openPanel();

        expect(panel.classList).toContain('puibe-loading');
    });

    // ng-select 21 (still allowed as peer dependency) renders the panel inside the ng-select and copies no host classes
    // to it, unless `appendTo` is set. The styles are not applied in Jest, so the rules are checked in the stylesheet.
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
                    '.ng-dropdown-panel.puibe-invalid',
                    '.ng-select.puibe-invalid .ng-dropdown-panel',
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

        it.each(['top', 'right', 'bottom', 'left'])(
            'keeps the white border towards the select at the %s of an invalid select',
            (position) => {
                const invalidPanel = rules.findIndex((rule) =>
                    rule.selectors.includes('.ng-select.puibe-invalid .ng-dropdown-panel')
                );
                const positionedPanel = rules.findIndex((rule) =>
                    rule.selectors.includes(`.ng-dropdown-panel.ng-select-${position}`)
                );

                expect(invalidPanel).toBeGreaterThanOrEqual(0);
                expect(positionedPanel).toBeGreaterThanOrEqual(0);
                expect(rules[positionedPanel].selectors).toContain(
                    `.ng-select.puibe-invalid .ng-dropdown-panel.ng-select-${position}`
                );
                // After the invalid border, so it wins with the same specificity.
                expect(positionedPanel).toBeGreaterThan(invalidPanel);
            }
        );
    });
});
