import { ChangeDetectionStrategy, Component, computed, input, model, output, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { NgTemplateOutlet } from '@angular/common';
import { PuiChoice, PuiChoiceTemplate, updateChoices } from '../choice/choice';
import { injectLabel } from '../labels/labels';

@Component({
    selector: 'pui-selectable-list',
    imports: [NgTemplateOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-selectable-list', role: 'group', '[attr.aria-label]': 'label()' },
    template: `
        <ng-content select="[slot='header']" />
        @if (filterable() && !review()) {
            <input
                data-part="filter"
                #search
                type="search"
                class="min-h-touch-min w-full rounded-field border border-input bg-surface px-control-padding-x"
                [attr.aria-label]="text('Practices.Choices_filter') + ': ' + label()"
                [placeholder]="text('Practices.Choices_filter')"
                [value]="query()"
                [disabled]="disabled()"
                (input)="query.set(search.value)"
            />
        }
        <div data-part="actions" class="flex flex-wrap items-center justify-between gap-stack-gap">
            @if (bulk() && !review()) {
                <label class="flex min-h-touch-min items-center gap-stack-gap">
                    <input
                        #all
                        type="checkbox"
                        class="size-choice accent-primary"
                        [disabled]="locked() || !available().length"
                        [checked]="available().length > 0 && count() === available().length"
                        [indeterminate]="count() > 0 && count() < available().length"
                        (change)="update(available(), all.checked)"
                        (blur)="touch.emit()"
                    />
                    <ng-content select="[slot='select-all']">{{ text('Practices.Choices_all') }}</ng-content> ({{
                        available().length
                    }})
                </label>
            }
            <button
                data-part="review"
                type="button"
                class="min-h-touch-min rounded-button px-2 text-primary underline aria-pressed:bg-accent"
                [disabled]="disabled()"
                [attr.aria-pressed]="review()"
                (click)="review.set(!review())"
            >
                @if (review()) {
                    <ng-content select="[slot='show-all']">{{ text('Practices.Choices_showAll') }}</ng-content>
                } @else {
                    <ng-content select="[slot='review']">{{ text('Practices.Choices_review') }}</ng-content>
                }
                ({{ selectedOptions().length }})
            </button>
        </div>
        <div data-part="options" class="grid overflow-auto">
            @for (option of visible(); track option.id) {
                <label
                    data-part="option"
                    class="flex min-h-touch-min items-center gap-control-inset rounded-field px-control-inset py-2 hover:bg-surface-hover has-checked:bg-accent has-disabled:opacity-60"
                >
                    <input
                        #item
                        data-part="indicator"
                        [attr.aria-label]="optionTemplate() ? option.label : null"
                        type="checkbox"
                        class="size-choice shrink-0 accent-primary"
                        [disabled]="locked() || option.disabled"
                        [checked]="selected().has(option.id)"
                        (change)="update([option.id], item.checked)"
                        (blur)="touch.emit()"
                    />
                    @if (optionTemplate(); as custom) {
                        <ng-container
                            *ngTemplateOutlet="
                                custom;
                                context: { $implicit: option, selected: selected().has(option.id) }
                            "
                        />
                    } @else {
                        <span data-part="label"
                            >{{ option.label }}
                            @if (option.description) {
                                <small data-part="description" class="block text-muted-foreground">{{
                                    option.description
                                }}</small>
                            }
                        </span>
                    }
                </label>
            } @empty {
                <p role="status" data-part="empty">
                    <ng-content select="[slot='empty']">{{ text('Practices.Choices_empty') }}</ng-content>
                </p>
            }
        </div>
        <ng-content select="[slot='footer']" />
    `,
})
export class PuiSelectableListComponent implements FormValueControl<string[]> {
    readonly optionTemplate = input<PuiChoiceTemplate>();
    readonly options = input.required<readonly PuiChoice[]>();
    readonly label = input.required<string>();
    readonly filterable = input(false);
    readonly bulk = input(false);
    readonly value = model<string[]>([]);
    readonly disabled = input(false);
    readonly readonly = input(false);
    readonly touch = output<void>();
    protected readonly text = injectLabel();
    protected readonly query = signal('');
    protected readonly review = signal(false);
    protected readonly locked = computed(() => this.disabled() || this.readonly());
    protected readonly selected = computed(() => new Set(this.value()));
    protected readonly selectedOptions = computed(() =>
        this.options().filter((option) => this.selected().has(option.id)),
    );
    protected readonly visible = computed(() => {
        if (this.review()) return this.selectedOptions();
        const term = this.filterable() ? this.query().trim().toLocaleLowerCase() : '';
        return this.options().filter((option) =>
            `${option.label} ${option.description ?? ''}`.toLocaleLowerCase().includes(term),
        );
    });
    protected readonly available = computed(() =>
        this.visible()
            .filter((option) => !option.disabled)
            .map((option) => option.id),
    );
    protected readonly count = computed(() => this.available().filter((id) => this.selected().has(id)).length);

    protected update(ids: string[], checked: boolean) {
        this.value.set(updateChoices(this.value(), ids, checked));
    }
}
