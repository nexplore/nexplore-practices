import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    input,
    model,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { form, FormField, FormValueControl } from '@angular/forms/signals';
import { injectLabel } from '../labels/labels';
@Directive({
    selector: '[puiEditableCell]',
    host: {
        class: 'pui-editable-cell',
        tabindex: '0',
        '(keydown.f2)': 'activate($event)',
        '(keydown.enter)': 'activate($event)',
    },
})
export class PuiEditableCellDirective {
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    activate(event: Event) {
        if (event.target !== this.host) return;
        event.preventDefault();
        this.host.querySelector<HTMLButtonElement>('pui-inline-edit button')?.click();
    }
}
@Component({
    selector: 'pui-inline-edit',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField],
    host: { class: 'pui-inline-edit', '[attr.aria-busy]': 'busy()' },
    template: ` @if (editing()) {
            <input
                #editor
                [formField]="field"
                [readOnly]="busy()"
                [attr.aria-label]="label(titleKey())"
                (keydown.enter)="commit($event)"
                (keydown.escape)="cancel($event)"
                (blur)="commit()"
            />
            @if (failed()) {
                <span role="alert">{{ label('Practices.Blocks_failed') }}</span>
            }
        } @else {
            <button
                type="button"
                #trigger
                [disabled]="disabled() || readonly()"
                (click)="begin()"
                (keydown.f2)="begin()"
            >
                {{ value() || label(titleKey()) }}
            </button>
        }`,
})
export class PuiInlineEditComponent implements FormValueControl<string> {
    readonly value = model('');
    readonly disabled = input(false);
    readonly readonly = input(false);
    readonly touch = output<void>();
    readonly titleKey = input('Practices.Blocks_edit');
    readonly save = input<(value: string) => Promise<void>>();
    readonly label = injectLabel();
    readonly editing = signal(false);
    readonly busy = signal(false);
    readonly failed = signal(false);
    readonly draft = signal('');
    readonly field = form(this.draft);
    private readonly editor = viewChild<ElementRef<HTMLInputElement>>('editor');
    private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
    private restore = false;
    constructor() {
        afterRenderEffect(() => {
            const editor = this.editor()?.nativeElement;
            const trigger = this.trigger()?.nativeElement;
            if (editor) {
                editor.focus();
                editor.select();
            } else if (trigger && this.restore) {
                this.restore = false;
                trigger.focus();
            }
        });
    }
    begin() {
        if (this.disabled() || this.readonly()) return;
        this.draft.set(this.value());
        this.failed.set(false);
        this.editing.set(true);
    }
    cancel(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        if (this.busy()) return;
        this.restore = true;
        this.editing.set(false);
        this.touch.emit();
    }
    async commit(event?: Event) {
        event?.preventDefault();
        if (!this.editing() || this.busy()) return;
        this.touch.emit();
        if (this.disabled() || this.readonly()) {
            this.editing.set(false);
            return;
        }
        const next = this.draft();
        this.busy.set(true);
        this.failed.set(false);
        try {
            if (next !== this.value()) {
                await this.save()?.(next);
                this.value.set(next);
            }
            this.restore = !!event;
            this.editing.set(false);
        } catch {
            this.failed.set(true);
            this.editor()?.nativeElement.focus();
        } finally {
            this.busy.set(false);
        }
    }
}
