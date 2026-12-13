import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catalog } from './features';
import { guidance } from './guidance';
import { ComparisonPreview } from './comparison-preview';

@Component({
    selector: 'app-related',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, ComparisonPreview],
    template: `
        @if (current(); as item) {
            <section>
                <h2>When to use it</h2>
                <ul>
                    <li><strong>Use</strong> {{ guide[item.name].use }}</li>
                    <li><strong>Avoid</strong> {{ guide[item.name].avoid }}</li>
                </ul>
                <p class="text-sm text-muted-foreground">{{ guide[item.name].caution }}</p>
            </section>
            <section>
                <header>
                    <h2>Compare alternatives</h2>
                    @if (item.group === 'Form controls' || item.group === 'Data' || item.name === 'Range selection') {
                        <a routerLink="/choosing-a-control">Choose by list size and task →</a>
                    }
                </header>
                <div class="comparisons">
                    @for (other of alternatives(); track other.route) {
                        <article>
                            <h3>
                                <a [routerLink]="other.route">{{ other.name }} →</a>
                            </h3>
                            <div class="sample">
                                @defer (on viewport) {
                                    <app-comparison-preview
                                        [item]="other"
                                        (commands)="commands.emit()"
                                        (shortcuts)="shortcuts.emit()"
                                    />
                                } @placeholder {
                                    <div></div>
                                }
                            </div>
                            <ul>
                                <li><strong>Use</strong> {{ guide[other.name].use }}</li>
                                <li><strong>Avoid</strong> {{ guide[other.name].avoid }}</li>
                            </ul>
                        </article>
                    }
                </div>
            </section>
        }
    `,
    styles: `
        :host {
            display: grid;
            width: 100%;
            min-width: 0;
            gap: var(--space-section-gap);
            padding-block: var(--space-section-gap);
        }
        section,
        article,
        ul {
            display: grid;
            align-content: start;
            gap: var(--space-stack-gap);
            min-width: 0;
        }
        header {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-stack-gap);
            align-items: baseline;
            justify-content: space-between;
        }
        h2,
        h3,
        ul,
        p {
            margin: 0;
        }
        h2 {
            font-size: 1.25rem;
        }
        h3 {
            font-size: 1.08rem;
        }
        a {
            color: var(--primary);
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
        section ul {
            padding: 0;
            list-style: none;
            font-size: 0.94rem;
            line-height: 1.5;
            max-width: 68ch;
        }
        section li {
            display: grid;
            grid-template-columns: 3.6em 1fr;
            padding: 0;
            margin: 0;
        }
        section li::before {
            content: none;
        }
        strong {
            font-weight: 500;
            color: var(--muted-foreground);
        }
        li:first-child strong {
            color: var(--primary);
        }
        .comparisons {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
            gap: var(--space-control-padding-x);
        }
        article {
            padding: min(4%, var(--space-control-padding-x));
            background: color-mix(in srgb, var(--muted) 68%, var(--surface));
            border-radius: var(--radius-size-surface-md);
            gap: var(--space-control-padding-x);
        }
        .sample {
            min-width: 0;
            min-height: 9rem;
            max-height: 19rem;
            overflow: auto;
            display: grid;
            align-items: safe center;
            grid-template-columns: minmax(0, 1fr);
            padding: var(--space-stack-gap);
            background: var(--surface);
            border-radius: var(--field-radius);
            container-type: inline-size;
        }
        @media (min-width: 48rem) {
            .sample {
                height: 16rem;
            }
        }
    `,
})
export class Related {
    readonly route = input.required<string>();
    readonly commands = output<void>();
    readonly shortcuts = output<void>();
    readonly current = computed(() => catalog.find((item) => item.route === this.route()));
    readonly alternatives = computed(() => {
        const current = this.current();
        return current
            ? guidance[current.name].related.flatMap((name) => catalog.filter((item) => item.name === name))
            : [];
    });
    readonly guide = guidance;
}
