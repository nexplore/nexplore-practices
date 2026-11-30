import '@angular/compiler';
import { ElementRef } from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { EMPTY, Subject } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeFileInputDirective } from './file-input.directive';

describe('PuibeFileInputDirective', () => {
    const defaultPlaceholder = 'No file selected';

    let directive: PuibeFileInputDirective;
    let updateOverlayText: jest.Mock;
    let setOverlayText: jest.Mock;
    let setLabelAlwaysVisible: jest.Mock;
    let value$: Subject<File | string | null>;
    let destroy$: Subject<void>;

    beforeEach(() => {
        updateOverlayText = jest.fn();
        setOverlayText = jest.fn();
        setLabelAlwaysVisible = jest.fn();
        value$ = new Subject();
        const formFieldService = {
            updateOverlayText,
            setOverlayText,
            setIcon: jest.fn(),
            setLabelAlwaysVisible,
            value$,
            iconClick$: EMPTY,
        } as unknown as FormFieldService;
        destroy$ = new Subject<void>();
        const translate = { instant: () => defaultPlaceholder } as unknown as TranslateService;

        directive = new PuibeFileInputDirective(
            new ElementRef(document.createElement('input')),
            formFieldService,
            destroy$ as unknown as DestroyService,
            translate
        );
    });

    describe('writeValue', () => {
        it('shows the placeholder again when the value is reset', () => {
            directive.ngOnInit();
            directive.writeValue(new File([], 'document.pdf'));
            updateOverlayText.mockClear();

            directive.writeValue(null);

            expect(updateOverlayText).toHaveBeenCalledWith({ text: defaultPlaceholder });
        });

        it('shows the placeholder for an empty string', () => {
            directive.ngOnInit();

            directive.writeValue('');

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: defaultPlaceholder });
        });

        it('shows a custom placeholder when the value is reset', () => {
            directive.placeholder = 'Upload your CV';
            directive.ngOnInit();

            directive.writeValue(null);

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: 'Upload your CV' });
        });

        it('shows the file name of a written file', () => {
            directive.ngOnInit();

            directive.writeValue(new File([], 'document.pdf'));

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: 'document.pdf' });
        });

        it('shows a written string value as is', () => {
            directive.ngOnInit();

            directive.writeValue('existing.pdf');

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: 'existing.pdf' });
        });

        it('keeps a value written before initialization', () => {
            directive.writeValue('existing.pdf');

            directive.ngOnInit();

            expect(setOverlayText).toHaveBeenLastCalledWith({ text: 'existing.pdf' });
        });
    });

    describe('value changes', () => {
        beforeEach(() => directive.ngOnInit());

        it('shows a string value as is', () => {
            value$.next('existing.pdf');

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: 'existing.pdf' });
        });

        it('shows the file name of a file', () => {
            value$.next(new File([], 'document.pdf'));

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: 'document.pdf' });
        });

        it('shows the placeholder for an empty value', () => {
            value$.next(null);

            expect(updateOverlayText).toHaveBeenLastCalledWith({ text: defaultPlaceholder });
        });
    });

    describe('label', () => {
        it('requires the label to be always visible, since the field shows its own text', () => {
            directive.ngOnInit();

            expect(setLabelAlwaysVisible).toHaveBeenCalledWith(true);
        });

        it('releases the label again when it is destroyed', () => {
            directive.ngOnInit();
            setLabelAlwaysVisible.mockClear();

            destroy$.next();

            expect(setLabelAlwaysVisible).toHaveBeenCalledWith(false);
        });
    });
});
