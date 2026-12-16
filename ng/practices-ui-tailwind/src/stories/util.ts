import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    contentChild,
    input,
    linkedSignal,
    resource,
    TemplateRef,
} from '@angular/core';
import {
    disabled,
    form,
    required,
    validate,
    validateAsync,
    type FieldTree,
    type ValidationError,
} from '@angular/forms/signals';

/** The field of a story: its initial value and rules. */
export interface StoryFieldConfig<TValue = unknown> {
    value?: TValue;
    required?: boolean;
    disabled?: boolean;
    /** Validates for 2 seconds, then reports a `notBob` error at random. */
    asyncValidator?: boolean;
    /** A custom validation of the value. */
    validator?: (value: TValue) => ValidationError.WithoutFieldTree | undefined;
}

/** The context of the template of a `pui-story-field`. */
export interface StoryFieldContext<TValue> {
    $implicit: FieldTree<TValue>;
}

/**
 * Creates a Signal Forms field from a story config and renders the projected template with it. The rules follow the
 * config, so the story controls of Storybook can change them.
 *
 * ```html
 * <pui-story-field [config]="{ value: true, required: required }">
 *     <ng-template let-field><pui-checkbox [formField]="field" /></ng-template>
 * </pui-story-field>
 * ```
 */
@Component({
    selector: 'pui-story-field',
    imports: [NgTemplateOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<ng-container *ngTemplateOutlet="template(); context: { $implicit: storyForm.value }" />`,
    host: { class: 'contents' },
})
export class PuiStoryFieldComponent {
    readonly config = input<StoryFieldConfig<any>>({});

    protected readonly template = contentChild.required<TemplateRef<StoryFieldContext<any>>>(TemplateRef);

    // The stories bind the field to different controls, so it holds any value
    private readonly _model = linkedSignal<{ value: any }>(() => ({ value: this.config().value ?? null }));

    protected readonly storyForm = form(this._model, (path) => {
        required(path.value, { when: () => !!this.config().required });
        disabled(path.value, () => !!this.config().disabled);
        validate(path.value, ({ value }) => this.config().validator?.(value()));
        validateAsync(path.value, {
            params: ({ value }) => (this.config().asyncValidator ? { value: value() } : undefined),
            factory: (params) =>
                resource({
                    params,
                    loader: () =>
                        new Promise<boolean>((resolve) => setTimeout(() => resolve(Math.random() > 0.5), 2000)),
                }),
            onSuccess: (valid) => (valid === false ? { kind: 'notBob' } : undefined),
            onError: () => undefined,
        });
    });
}
