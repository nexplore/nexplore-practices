import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    Injectable,
    model,
    signal,
    viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { PuiShortcutService } from '../shortcuts/shortcuts';
import { PuiSheetComponent } from '../sheet/sheet';
import { injectLabel } from '../labels/labels';
export interface PaletteCommand {
    id: string;
    label: string;
    group?: string;
    shortcut?: string;
    run?: () => void;
    children?: readonly PaletteCommand[];
}
export type CommandSearch = (query: string, abort: AbortSignal) => Promise<readonly PaletteCommand[]>;
export function fuzzyMatch(name: string, query: string) {
    const text = name.toLowerCase();
    let index = 0;
    for (const letter of query.trim().toLowerCase()) {
        index = text.indexOf(letter, index);
        if (index < 0) return false;
        index++;
    }
    return true;
}
@Injectable({ providedIn: 'root' })
export class PuiCommandRegistry {
    readonly commands = signal<readonly PaletteCommand[]>([]);
    readonly providers = signal<CommandSearch[]>([]);
    readonly recent = signal<string[]>([]);
    register(command: PaletteCommand) {
        if (this.commands().some((item) => item.id === command.id)) throw new Error(`Duplicate command ${command.id}`);
        this.commands.update((items) => [...items, command]);
        return () => this.commands.update((items) => items.filter((item) => item !== command));
    }
    searchWith(provider: CommandSearch) {
        this.providers.update((items) => [...items, provider]);
        return () => this.providers.update((items) => items.filter((item) => item !== provider));
    }
    execute(command: PaletteCommand) {
        this.recent.update((ids) => [command.id, ...ids.filter((id) => id !== command.id)].slice(0, 5));
        command.run?.();
    }
}
let paletteId = 0;
@Component({
    selector: 'pui-command-palette',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent, FormField],
    host: { class: 'pui-command-palette' },
    template: `<pui-sheet
        [side]="{ compact: 'bottom', touch: 'bottom', wide: 'top' }"
        [(open)]="open"
        titleKey="Practices.Blocks_commands"
    >
        @if (path().length) {
            <button type="button" (click)="back()">{{ label('Practices.Blocks_back') }}</button>
        }
        <input
            #search
            role="combobox"
            [placeholder]="label('Practices.Blocks_search')"
            [formField]="field"
            [attr.aria-label]="label('Practices.Blocks_search')"
            [attr.aria-expanded]="open()"
            [attr.aria-controls]="id"
            [attr.aria-activedescendant]="results()[active()] ? id + '-' + active() : null"
            (keydown)="key($event)"
        />
        @if (searchFailed()) {
            <p role="status">{{ label('Practices.Blocks_searchFailed') }}</p>
        }
        <div role="listbox" [id]="id" [attr.aria-label]="label('Practices.Blocks_commands')">
            @for (item of results(); track item.id; let index = $index) {
                @if (index === 0 || group(item) !== group(results()[index - 1])) {
                    <h3 role="presentation">{{ label(group(item)) }}</h3>
                }
                <button
                    type="button"
                    role="option"
                    tabindex="-1"
                    [id]="id + '-' + index"
                    [attr.aria-selected]="index === active()"
                    (click)="choose(item)"
                >
                    {{ label(item.label) }}<kbd>{{ item.shortcut }}</kbd>
                </button>
            } @empty {
                <span>{{ label('Practices.Blocks_empty') }}</span>
            }
        </div></pui-sheet
    >`,
})
export class PuiCommandPaletteComponent {
    readonly registry = inject(PuiCommandRegistry);
    readonly label = injectLabel();
    readonly id = `pui-palette-${++paletteId}`;
    readonly open = model(false);
    readonly query = signal('');
    readonly field = form(this.query);
    readonly active = signal(0);
    readonly searchFailed = signal(false);
    readonly path = signal<PaletteCommand[]>([]);
    private readonly remote = signal<readonly PaletteCommand[]>([]);
    private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
    group(item: PaletteCommand) {
        return !this.query() && this.registry.recent().includes(item.id)
            ? 'Practices.Blocks_recent'
            : (item.group ?? 'Practices.Blocks_commands');
    }
    readonly results = computed(() => {
        const path = this.path();
        const local = path[path.length - 1]?.children ?? this.registry.commands();
        const items = new Map(
            local.filter((item) => fuzzyMatch(this.label(item.label), this.query())).map((item) => [item.id, item])
        );
        for (const item of this.remote()) if (!items.has(item.id)) items.set(item.id, item);
        const order = (item: PaletteCommand) =>
            this.group(item) === 'Practices.Blocks_recent' ? this.registry.recent().indexOf(item.id) : 10;
        return [...items.values()].sort(
            (left, right) => order(left) - order(right) || this.group(left).localeCompare(this.group(right))
        );
    });
    constructor() {
        inject(DestroyRef).onDestroy(
            inject(PuiShortcutService).register({
                keys: 'mod+k',
                label: 'Practices.Blocks_commands',
                allowInput: true,
                run: () => this.open.update((value) => !value),
            })
        );
        effect((cleanup) => {
            this.active.set(0);
            this.remote.set([]);
            this.searchFailed.set(false);
            if (!this.open()) {
                this.path.set([]);
                this.query.set('');
                return;
            }
            const query = this.query();
            if (this.path().length) return;
            const abort = new AbortController();
            cleanup(() => abort.abort());
            for (const provider of this.registry.providers())
                provider(query, abort.signal)
                    .then((items) => {
                        if (!abort.signal.aborted) this.remote.update((previous) => [...previous, ...items]);
                    })
                    .catch(() => {
                        if (!abort.signal.aborted) this.searchFailed.set(true);
                    });
        });
        afterRenderEffect(() => {
            if (this.open()) {
                const input = this.search().nativeElement;
                input.focus();
                input.ownerDocument
                    .getElementById(`${this.id}-${this.active()}`)
                    ?.scrollIntoView?.({ block: 'nearest' });
            }
        });
    }
    back() {
        this.path.update((items) => items.slice(0, -1));
        this.query.set('');
    }
    choose(item: PaletteCommand) {
        if (item.children) {
            this.path.update((items) => [...items, item]);
            this.query.set('');
        } else {
            this.open.set(false);
            this.registry.execute(item);
        }
    }
    key(event: KeyboardEvent) {
        const length = this.results().length;
        if (event.key === 'Backspace' && !this.query() && this.path().length) {
            this.back();
            return;
        }
        if (!length) return;
        if (event.key === 'Enter') this.choose(this.results()[this.active()] ?? this.results()[0]);
        else if (['ArrowUp', 'ArrowDown'].includes(event.key))
            this.active.update((index) => (index + length + (event.key === 'ArrowDown' ? 1 : -1)) % length);
        else return;
        event.preventDefault();
    }
}
