import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { MissingTranslationHandler, TranslateLoader, TranslateModule, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import {
    REWRITE_RESOURCE_CONFIG,
    RewriteMissingTranslationHandler,
    RewriteResourceConfig,
} from './missing-translation.handler';

const mockTranslation = {
    Base: {
        Sample_Fallback: 'Fallback',
    },
    Other: {
        Sample_Foo: 'Foo (From "Other.Sample_Foo")',
        Interpolate_Sample: 'Interpolate from: {{ name }}',
    },
    Fallback: {
        Sample_Foo: 'Foo (From "Fallback.Sample_Foo")',
        Sample_Bar: 'Bar (From "Fallback.Sample_Bar")',
    },
    SomethingElse: {
        Sample_Foo: 'Foo (From "SomethingElse.Sample_Foo")',
    },
};

class FakeLoader implements TranslateLoader {
    getTranslation(_lang: string) {
        return of(mockTranslation);
    }
}

describe('MissingTranslationHandler', () => {
    let translate: TranslateService;

    const configureTestBed = (rewriteConfig: RewriteResourceConfig) => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [
                TranslateModule.forRoot({
                    loader: { provide: TranslateLoader, useClass: FakeLoader },
                    missingTranslationHandler: {
                        provide: MissingTranslationHandler,
                        useClass: RewriteMissingTranslationHandler,
                    },
                }),
            ],
            providers: [
                {
                    provide: REWRITE_RESOURCE_CONFIG,
                    useValue: rewriteConfig,
                },
            ],
        }).compileComponents();

        translate = TestBed.inject(TranslateService);
        void translate.setFallbackLang('en');
    };

    it('should resolve a translation that does not require rewriting', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
        });
        const result = translate.instant('SomethingElse.Sample_Foo');
        expect(result).toEqual(mockTranslation.SomethingElse.Sample_Foo);
    });

    it('should rewrite and resolve resource types, if a rewrite-to type has been specified', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
        });
        const result = translate.instant('Base.Sample_Foo');
        expect(result).toEqual(mockTranslation.Other.Sample_Foo);
    });

    it('should interpolate for rewritten ressources ', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
        });
        const result = translate.instant('Other.Interpolate_Sample', { name: 'Other' });
        expect(result).toEqual('Interpolate from: Other');
    });

    it("should rewrite and resolve resource types, if the rewrite-to type isn't, but a fallback type is specified", async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
        });
        const result = translate.instant('Base.Sample_Bar');
        expect(result).toEqual(mockTranslation.Fallback.Sample_Bar);
    });

    it('should not rewrite and resolve resource types, if neither a rewrite-to, nor a fallback type is specified', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
        });
        const result = translate.instant('Base.Sample_Title');
        expect(result).toEqual('Base.Sample_Title');
    });

    it('should perform correct formatting if function is provided', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Fallback',
                },
            },
            missingKeyTransformFn: (key: string) => `[${key}]`,
        });
        const result = translate.instant('Base.Sample_Title');
        expect(result).toEqual('[Base.Sample_Title]');
    });

    it('should not fail if only a rewrite-to type is specified, but the resource type does not exist', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                },
            },
        });
        const result = translate.instant('Base.Sample_Title');
        expect(result).toEqual('Base.Sample_Title');
    });

    it('should be able to use the rewrite-from key as a fallback key', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Base',
                },
            },
        });

        const result = translate.instant('Base.Sample_Fallback');
        expect(result).toEqual(mockTranslation.Base.Sample_Fallback);
    });

    it('should treat a key as missing instead of recursing, if two resource types rewrite to each other', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'B' },
                B: { rewriteTo: 'A' },
            },
        });

        expect(translate.instant('A.Sample_Title')).toEqual('A.Sample_Title');
        expect(translate.instant('B.Sample_Title')).toEqual('B.Sample_Title');
    });

    it('should treat a key as missing instead of recursing, if a resource type rewrites to itself', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'A' },
            },
            missingKeyTransformFn: (key: string) => `[${key}]`,
        });

        expect(translate.instant('A.Sample_Title')).toEqual('[A.Sample_Title]');
    });

    it('should treat a key as missing instead of recursing, if a resource type falls back to itself', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                Base: {
                    rewriteTo: 'Other',
                    fallbackTo: 'Base',
                },
            },
        });

        expect(translate.instant('Base.Sample_Title')).toEqual('Base.Sample_Title');
    });

    it('should treat a key as missing instead of recursing, if a cyclic rewrite makes the key longer each time', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'B.Sub' },
                B: { rewriteTo: 'A' },
            },
        });

        expect(translate.instant('A.Sample_Title')).toEqual('A.Sample_Title');
    });

    it('should still use the fallback, if the rewrite-to type is part of a cycle', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'B', fallbackTo: 'Fallback' },
                B: { rewriteTo: 'A' },
            },
        });

        expect(translate.instant('A.Sample_Bar')).toEqual(mockTranslation.Fallback.Sample_Bar);
    });

    it('should stop a repeating cycle right away instead of at the maximum depth', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'B', fallbackTo: 'B' },
                B: { rewriteTo: 'A', fallbackTo: 'A' },
            },
        });
        const handle = jest.spyOn(RewriteMissingTranslationHandler.prototype, 'handle');

        expect(translate.instant('A.Sample_Title')).toEqual('A.Sample_Title');
        // Every level tries both rewriteTo and fallbackTo, so stopping only at the maximum depth would take ~2^10 calls.
        expect(handle.mock.calls.length).toBeLessThan(10);

        handle.mockRestore();
    });

    it('should still resolve chained rewrites without a cycle', async () => {
        await configureTestBed({
            rewriteTypeConfig: {
                A: { rewriteTo: 'Base' },
                Base: { rewriteTo: 'Other' },
            },
        });

        expect(translate.instant('A.Sample_Foo')).toEqual(mockTranslation.Other.Sample_Foo);
    });
});

