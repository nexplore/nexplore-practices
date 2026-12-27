import { ChangeDetectionStrategy, Component, DestroyRef, inject, model } from '@angular/core';
import { PuiActionRegistry } from '../actions/registry';
import { PuiSheetComponent } from '../sheet/sheet';
import { injectLabel } from '../labels/labels';

@Component({
    selector: 'pui-shortcut-help-dialog',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent],
    host: { class: 'pui-shortcut-help-dialog' },
    template: `<pui-sheet [(open)]="open" side="auto" titleKey="Practices.Blocks_help"
        ><h2 slot="title" class="m-0">{{ label('Practices.Blocks_help') }}</h2>
        <dl>
            @for (entry of service.shortcuts(); track entry) {
                <dt>{{ label(entry.title) }}</dt>
                <dd>
                    <kbd>{{ entry.shortcut }}</kbd>
                </dd>
            }
        </dl></pui-sheet
    >`,
})
export class PuiShortcutHelpDialogComponent {
    readonly service = inject(PuiActionRegistry);
    readonly label = injectLabel();
    readonly open = model(false);
    constructor() {
        inject(DestroyRef).onDestroy(
            this.service.register({
                id: 'pui.help',
                shortcut: '?',
                annotations: { readOnlyHint: true },
                surfaces: ['shortcut'],
                title: 'Practices.Blocks_help',
                run: () => this.open.update((value) => !value),
            })
        );
    }
}
