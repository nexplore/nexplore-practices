import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    Directive,
    DOCUMENT,
    effect,
    ElementRef,
    inject,
    Injectable,
    input,
    model,
    signal,
    untracked,
} from '@angular/core';
import { PuiSheetComponent } from '../sheet/sheet';
import { injectLabel } from '../labels/labels';
export interface PuiShortcut {
    keys: string;
    label: string;
    run: () => void;
    scope?: HTMLElement;
    allowInput?: boolean;
}
export function shortcutKey(event: KeyboardEvent) {
    return [
        event.ctrlKey || event.metaKey ? 'mod' : '',
        event.altKey ? 'alt' : '',
        event.shiftKey && event.key !== '?' ? 'shift' : '',
        event.key.toLowerCase(),
    ]
        .filter(Boolean)
        .join('+');
}
@Injectable({ providedIn: 'root' })
export class PuiShortcutService {
    private readonly bindings = signal<PuiShortcut[]>([]);
    readonly entries = this.bindings.asReadonly();
    private sequence = '';
    private expires = 0;
    constructor() {
        const doc = inject(DOCUMENT);
        const listener = (event: KeyboardEvent) => this.dispatch(event);
        doc.addEventListener('keydown', listener);
        inject(DestroyRef).onDestroy(() => doc.removeEventListener('keydown', listener));
    }
    register(binding: PuiShortcut) {
        const keys = binding.keys.trim().toLowerCase().replace(/\s+/g, ' ');
        if (
            !keys ||
            untracked(this.entries).some(
                (item) =>
                    item.scope === binding.scope &&
                    (item.keys === keys || item.keys.startsWith(keys + ' ') || keys.startsWith(item.keys + ' ')),
            )
        )
            throw new Error(`Shortcut conflict: ${keys}`);
        const entry = { ...binding, keys };
        this.bindings.update((items) => [...items, entry]);
        return () => this.bindings.update((items) => items.filter((item) => item !== entry));
    }
    dispatch(event: KeyboardEvent) {
        if (
            event.defaultPrevented ||
            event.isComposing ||
            event.repeat ||
            ['Shift', 'Control', 'Meta', 'Alt'].includes(event.key)
        )
            return;
        const target = event.target instanceof Element ? event.target : null;
        const items = this.entries().filter(
            (entry) =>
                (!entry.scope || entry.scope.contains(target)) &&
                (entry.allowInput || !target?.closest('input,textarea,select,[contenteditable=true],[role=textbox]')),
        );
        const key = shortcutKey(event);
        const now = Date.now();
        let sequence = this.sequence && now < this.expires ? `${this.sequence} ${key}` : key;
        const matches = (prefix: string) =>
            items.filter((item) => item.keys === prefix || item.keys.startsWith(prefix + ' '));
        if (!matches(sequence).length) sequence = key;
        const found = matches(sequence);
        this.sequence = '';
        if (!found.length) return;
        event.preventDefault();
        const exact = found
            .filter((item) => item.keys === sequence)
            .sort((left, right) =>
                !left.scope ? 1 : !right.scope ? -1 : left.scope.contains(right.scope) ? 1 : -1,
            )[0];
        if (exact) exact.run();
        else {
            this.sequence = sequence;
            this.expires = now + 1000;
        }
    }
}
@Directive({ selector: '[puiShortcut]', host: { class: 'pui-shortcut' } })
export class PuiShortcutDirective {
    readonly keys = input.required<string>({ alias: 'puiShortcut' });
    readonly shortcutLabel = input.required<string>();
    readonly scope = input<HTMLElement>();
    private readonly service = inject(PuiShortcutService);
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    constructor() {
        effect((cleanup) =>
            cleanup(
                this.service.register({
                    keys: this.keys(),
                    label: this.shortcutLabel(),
                    scope: this.scope(),
                    run: () => this.host.click(),
                }),
            ),
        );
    }
}
@Component({
    selector: 'pui-shortcut-help-dialog',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent],
    host: { class: 'pui-shortcut-help-dialog' },
    template: `<pui-sheet [(open)]="open" side="auto" titleKey="Practices.Blocks_help"
        ><h2 slot="title" class="m-0">{{ label('Practices.Blocks_help') }}</h2>
        <dl>
            @for (entry of service.entries(); track entry) {
                <dt>{{ label(entry.label) }}</dt>
                <dd>
                    <kbd>{{ entry.keys }}</kbd>
                </dd>
            }
        </dl></pui-sheet
    >`,
})
export class PuiShortcutHelpDialogComponent {
    readonly service = inject(PuiShortcutService);
    readonly label = injectLabel();
    readonly open = model(false);
    constructor() {
        inject(DestroyRef).onDestroy(
            this.service.register({
                keys: '?',
                label: 'Practices.Blocks_help',
                run: () => this.open.update((value) => !value),
            }),
        );
    }
}
