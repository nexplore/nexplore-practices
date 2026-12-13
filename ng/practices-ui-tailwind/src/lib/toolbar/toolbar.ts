import {
    afterNextRender,
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    booleanAttribute,
    contentChildren,
    output,
    Directive,
    ElementRef,
    inject,
    Injector,
    input,
    signal,
} from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';

import { injectLabel } from '../labels/labels';
import { PuiIconComponent } from '../icons/icon.component';
export function visibleActions(widths: number[], available: number, trigger: number, reserveMore = false, gap = 0) {
    const total = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, widths.length - 1) * gap;
    if (!reserveMore && total <= available) return widths.length;
    let remaining = available - trigger;
    const end = widths.findIndex((width) => (remaining -= width + gap) < 0);
    return end === -1 ? widths.length : end;
}
@Directive({
    selector: '[puiToolbarOverflow]',
    exportAs: 'puiToolbarOverflow',
    host: { class: 'pui-toolbar-overflow', '(keydown)': 'key($event)', '(focusin)': 'remember($event)' },
})
export class PuiToolbarOverflowDirective {
    readonly count = signal(Infinity);
    readonly reserveMore = signal(false);
    readonly activeIndex = signal(0);
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    private readonly injector = inject(Injector);
    constructor() {
        afterRenderEffect((cleanup) => {
            if (typeof ResizeObserver === 'undefined') return;
            const measure = () => {
                const probes = Array.from(this.host.querySelectorAll<HTMLElement>('.pui-toolbar-probes>button'));
                const trigger = probes.pop();
                if (trigger)
                    this.fit(
                        visibleActions(
                            probes.map((item) => item.getBoundingClientRect().width),
                            this.host.clientWidth,
                            trigger.getBoundingClientRect().width,
                            this.reserveMore(),
                            Number.parseFloat(getComputedStyle(this.host).columnGap) || 0,
                        ),
                    );
            };
            const observer = new ResizeObserver(measure);
            observer.observe(this.host);
            const probes = this.host.querySelector('.pui-toolbar-probes');
            if (probes) observer.observe(probes);
            cleanup(() => observer.disconnect());
            measure();
        });
    }
    fit(count: number) {
        const focused = this.host.ownerDocument.activeElement;
        this.count.set(count);
        if (focused?.parentElement !== this.host) return;
        afterNextRender(
            () => {
                const document = this.host.ownerDocument;
                if (!focused.isConnected && document.activeElement === document.body) {
                    this.buttons()
                        .find((button) => button.tabIndex === 0)
                        ?.focus({ preventScroll: true });
                }
            },
            { injector: this.injector },
        );
    }
    private buttons() {
        return Array.from(this.host.querySelectorAll<HTMLButtonElement>(':scope > button:not(:disabled)'));
    }
    remember(event: FocusEvent) {
        if (event.target instanceof HTMLButtonElement && event.target.parentElement === this.host) {
            this.activeIndex.set(Array.from(this.host.querySelectorAll(':scope > button')).indexOf(event.target));
        }
    }
    key(event: KeyboardEvent) {
        const items = this.buttons();
        const index = items.indexOf(event.target as HTMLButtonElement);
        if (index < 0) return;
        const last = items.length - 1;
        const keys: Record<string, number> = {
            Home: 0,
            End: last,
            ArrowRight: (index + 1) % items.length,
            ArrowLeft: (index + last) % items.length,
        };
        if (event.key in keys) {
            event.preventDefault();
            items[keys[event.key]].focus();
        }
    }
}
@Component({
    selector: 'pui-toolbar-group',
    host: { class: 'pui-toolbar-group' },
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
})
export class PuiToolbarGroupComponent {
    readonly label = input<string>();
    readonly overflow = input(false, { transform: booleanAttribute });
}

@Component({
    selector: 'pui-toolbar-action',
    host: { class: 'pui-toolbar-action' },
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '',
})
export class PuiToolbarActionComponent {
    readonly group = inject(PuiToolbarGroupComponent, { optional: true });
    readonly label = input.required<string>();
    readonly icon = input<string>();
    readonly disabled = input(false, { transform: booleanAttribute });
    readonly primary = input(false, { transform: booleanAttribute });
    readonly checked = input<boolean>();
    readonly triggered = output<void>();
}

@Component({
    selector: 'pui-toolbar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiToolbarOverflowDirective],
    imports: [CdkMenuModule, PuiIconComponent],
    host: { class: 'pui-toolbar', role: 'toolbar', '[attr.aria-label]': 'label(titleKey())' },
    template: ` <div class="pui-toolbar-probes" inert aria-hidden="true">
            @for (item of candidates(); track item) {
                <button type="button">
                    @if (item.icon(); as icon) {
                        <pui-icon [name]="icon" />
                    } @else {
                        {{ label(item.label()) }}
                    }
                </button>
            }
            <button type="button"><pui-icon name="more" /></button>
        </div>
        @for (item of visible(); track item) {
            <button
                type="button"
                [attr.data-primary]="item.primary() || null"
                [disabled]="item.disabled()"
                [attr.aria-pressed]="item.checked() ?? null"
                [tabIndex]="tabStop() === $index ? 0 : -1"
                [attr.aria-label]="label(item.label())"
                [attr.title]="item.icon() ? label(item.label()) : null"
                (click)="item.triggered.emit()"
            >
                @if (item.icon(); as icon) {
                    <pui-icon [name]="icon" />
                } @else {
                    {{ label(item.label()) }}
                }
            </button>
        }
        @if (hiddenGroups().length) {
            <button
                type="button"
                [tabIndex]="tabStop() === visible().length ? 0 : -1"
                [cdkMenuTriggerFor]="menu"
                class="pui-toolbar-more"
                [attr.aria-label]="label('Practices.Blocks_more') + ' · ' + label(titleKey())"
            >
                <pui-icon name="more" />
            </button>
        }
        <ng-template #menu>
            <div cdkMenu class="pui-toolbar-menu">
                @for (section of hiddenGroups(); track section.items[0]) {
                    <div cdkMenuGroup [attr.aria-label]="section.title ? label(section.title) : null">
                        @if (section.title) {
                            <span aria-hidden="true">{{ label(section.title) }}</span>
                        }
                        @for (item of section.items; track item) {
                            @if (item.checked() !== undefined) {
                                <button
                                    type="button"
                                    cdkMenuItemCheckbox
                                    [cdkMenuItemDisabled]="item.disabled()"
                                    [cdkMenuItemChecked]="!!item.checked()"
                                    (cdkMenuItemTriggered)="item.triggered.emit()"
                                >
                                    {{ label(item.label()) }}
                                    @if (item.checked()) {
                                        <pui-icon name="check" />
                                    }
                                </button>
                            } @else {
                                <button
                                    type="button"
                                    cdkMenuItem
                                    [cdkMenuItemDisabled]="item.disabled()"
                                    (cdkMenuItemTriggered)="item.triggered.emit()"
                                >
                                    {{ label(item.label()) }}
                                </button>
                            }
                        }
                    </div>
                }
            </div>
        </ng-template>`,
})
export class PuiToolbarComponent {
    readonly titleKey = input('Practices.Blocks_actions');
    readonly overflow = inject(PuiToolbarOverflowDirective);
    private readonly actions = contentChildren(PuiToolbarActionComponent, { descendants: true });
    protected readonly candidates = computed(() => this.actions().filter((item) => !item.group?.overflow()));
    protected readonly visible = computed(() => {
        const items = this.candidates();
        let end = Math.min(this.overflow.count(), items.length);
        const group = items[end]?.group;
        while (group && end > 0 && items[end - 1].group === group) end--;
        return items.slice(0, end);
    });
    protected readonly hiddenGroups = computed(() => {
        const visible = new Set(this.visible());
        const sections: { title?: string; items: PuiToolbarActionComponent[] }[] = [];
        for (const item of this.actions()) {
            if (visible.has(item)) continue;
            const last = sections[sections.length - 1];
            if (last && last.items[0].group === item.group) last.items.push(item);
            else sections.push({ title: item.group?.label(), items: [item] });
        }
        return sections;
    });
    constructor() {
        afterRenderEffect(() => this.overflow.reserveMore.set(this.candidates().length < this.actions().length));
    }
    protected readonly tabStop = computed(() => {
        const items = this.visible();
        const index = this.overflow.activeIndex();
        if (items[index] && !items[index].disabled()) return index;
        if (this.hiddenGroups().length && index >= items.length) return items.length;
        const first = items.findIndex((item) => !item.disabled());
        return first < 0 ? items.length : first;
    });
    readonly label = injectLabel();
}
