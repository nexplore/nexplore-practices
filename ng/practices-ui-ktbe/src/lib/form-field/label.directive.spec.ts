import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuibeFileInputDirective } from '../file-input/file-input.directive';
import { FormFieldService } from './form-field.service';
import { PuibeLabelDirective } from './label.directive';

@Component({
    standalone: true,
    imports: [PuibeLabelDirective],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <div>
            <label puibeLabel [alwaysVisible]="alwaysVisible">Dokument</label>
        </div>
    `,
})
class TestHostComponent {
    public alwaysVisible = false;
}

@Component({
    standalone: true,
    imports: [PuibeLabelDirective],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <div>
            <label puibeLabel alwaysVisible>Bare</label>
            <label puibeLabel alwaysVisible="false">Disabled</label>
        </div>
    `,
})
class TestAttributeHostComponent {}

describe('PuibeLabelDirective', () => {
    function setup(alwaysVisible = false) {
        const fixture = TestBed.createComponent(TestHostComponent);
        fixture.componentInstance.alwaysVisible = alwaysVisible;
        fixture.detectChanges();
        const service = fixture.debugElement.injector.get(FormFieldService);
        const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
        return { fixture, service, label };
    }

    it('should be hidden and act as placeholder by default', () => {
        const { service, label } = setup();

        expect(label.classList).toContain('opacity-0');
        expect(service.getLabelAsPlaceholder()).toBe(label.innerText);
    });

    it('should be visible and not act as placeholder with alwaysVisible', () => {
        const { service, label } = setup(true);

        expect(label.classList).toContain('opacity-100');
        expect(service.getLabelAsPlaceholder()).toBeNull();
    });

    it('should treat a bare alwaysVisible attribute as true and "false" as false', () => {
        const fixture = TestBed.createComponent(TestAttributeHostComponent);
        fixture.detectChanges();
        const [bare, disabled] = Array.from(fixture.nativeElement.querySelectorAll('label')) as HTMLLabelElement[];

        expect(bare.classList).toContain('opacity-100');
        expect(disabled.classList).toContain('opacity-0');
    });

    it('should be visible and not act as placeholder if the control requires it', () => {
        const { fixture, service, label } = setup();

        service.requireLabelAlwaysVisible();
        fixture.detectChanges();

        expect(label.classList).toContain('opacity-100');
        expect(service.getLabelAsPlaceholder()).toBeNull();
    });

    it('should act as placeholder again when the control releases the label', () => {
        const { fixture, service, label } = setup();

        const release = service.requireLabelAlwaysVisible();
        fixture.detectChanges();
        release();
        fixture.detectChanges();

        expect(label.classList).toContain('opacity-0');
        expect(service.getLabelAsPlaceholder()).toBe(label.innerText);
    });

    it('should stay visible as long as any control requires it', () => {
        const { fixture, service, label } = setup();

        const releaseFirst = service.requireLabelAlwaysVisible();
        const releaseSecond = service.requireLabelAlwaysVisible();
        releaseFirst();
        releaseFirst();
        fixture.detectChanges();

        expect(label.classList).toContain('opacity-100');

        releaseSecond();
        fixture.detectChanges();

        expect(label.classList).toContain('opacity-0');
    });
});

type FieldContent = 'file' | 'otherFile' | 'text';

@Component({
    standalone: true,
    imports: [PuibeLabelDirective, PuibeFileInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <div>
            <label puibeLabel alwaysVisible="false">Dokument</label>
            @switch (content()) {
                @case ('file') {
                    <input type="file" puibeInput [formControl]="control" />
                }
                @case ('otherFile') {
                    <input type="file" puibeInput [formControl]="control" placeholder="Other" />
                }
                @default {
                    <input type="text" [formControl]="control" />
                }
            }
        </div>
    `,
})
class TestFileInputHostComponent {
    public readonly content = signal<FieldContent>('file');
    public readonly control = new FormControl<File | string | null>(null);
}

describe('PuibeLabelDirective with a file input', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    });

    function setup() {
        const fixture = TestBed.createComponent(TestFileInputHostComponent);
        fixture.detectChanges();
        const service = fixture.debugElement.children[0].injector.get(FormFieldService);
        const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
        const show = (content: FieldContent) => {
            fixture.componentInstance.content.set(content);
            fixture.detectChanges();
        };
        return { service, label, show };
    }

    it('should be visible even if alwaysVisible is set to false', () => {
        const { service, label } = setup();

        expect(label.classList).toContain('opacity-100');
        expect(service.getLabelAsPlaceholder()).toBeNull();
    });

    it('should act as placeholder again after the file input was replaced by another input', () => {
        const { service, label, show } = setup();

        show('text');

        expect(label.classList).toContain('opacity-0');
        expect(service.getLabelAsPlaceholder()).toBe(label.innerText);
    });

    it('should be visible again when switching back to the file input', () => {
        const { label, show } = setup();

        show('text');
        show('file');

        expect(label.classList).toContain('opacity-100');
    });

    it('should stay visible when the file input is replaced by another file input', () => {
        const { label, show } = setup();

        show('otherFile');

        expect(label.classList).toContain('opacity-100');
    });
});
