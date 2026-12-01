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
});
