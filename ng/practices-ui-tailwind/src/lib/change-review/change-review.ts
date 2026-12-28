import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiIconName } from '../icons/icon-names';
import { injectLabel } from '../labels/labels';
import { PuiDiff, PuiDiffComponent } from './diff';
import { PuiDraft } from './drafts';

@Component({
    selector: 'pui-change-set',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-change-set', role: 'group', '[attr.aria-label]': 'heading()' },
    template: `
        <header>{{ heading() }}<ng-content select="[slot=context]" /><ng-content select="[slot=summary]" /></header>
        <ng-content />
        <footer><ng-content select="[slot=actions]" /></footer>
    `,
})
export class PuiChangeSetComponent {
    readonly heading = input.required<string>();
}

@Component({
    selector: 'pui-change-item',
    imports: [PuiIconComponent, PuiDiffComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-change-item', '[attr.data-kind]': 'kind()' },
    template: `
        @let operation = label(labels[kind()]);
        @if (included() !== undefined) {
            <label>
                <input
                    #check
                    type="checkbox"
                    [checked]="included()"
                    [disabled]="selectionDisabled()"
                    (change)="included.set(check.checked)"
                    [attr.aria-label]="label('Practices.Review_include', { name: name() }) + ' (' + operation + ')'"
                />
            </label>
        }
        <details [open]="expanded()" (toggle)="expanded.set(panel.open)" #panel>
            <summary>
                <pui-icon name="chevron-right" size="xs" />
                <span class="operation" [title]="operation">
                    <span aria-hidden="true">{{ symbols[kind()] }}</span>
                    <span class="sr-only">{{ operation }}</span>
                </span>
                @if (kind() === 'remove') {
                    <del>{{ name() }}</del>
                } @else {
                    <span>{{ name() }}</span>
                }
            </summary>
            <div class="excerpt">
                @for (change of changes(); track $index) {
                    <pui-diff [change]="change" />
                }
                <ng-content />
            </div>
        </details>
        <ng-content select="[slot=action]">
            @if (action(); as detail) {
                <button type="button" [attr.aria-label]="detail.label" [title]="detail.label" (click)="activate.emit()">
                    <pui-icon [name]="detail.icon ?? 'edit'" size="xs" />
                </button>
            }
        </ng-content>
    `,
})
export class PuiChangeItemComponent {
    readonly name = input.required<string>();
    readonly kind = input.required<PuiDraft<unknown>['kind']>();
    readonly changes = input<readonly PuiDiff[]>([]);
    readonly included = model<boolean>();
    readonly selectionDisabled = input(false);
    readonly expanded = model(false);
    readonly action = input<{ label: string; icon?: PuiIconName }>();
    readonly activate = output<void>();
    protected readonly label = injectLabel();
    protected readonly symbols = { add: '+', update: '↻', remove: '−' };
    protected readonly labels = {
        add: 'Practices.Review_add',
        update: 'Practices.Review_update',
        remove: 'Practices.Review_remove',
    } as const;
}
