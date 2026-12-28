import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiIconComponent, PuiToolbarActionComponent, PuiToolbarComponent } from '@nexplore/practices-ui-tailwind';
import type { Feature } from './features';

interface Collection {
    category: string;
    icon: string;
    items: readonly Feature[];
}

@Component({
    selector: 'nav[appGuideCollections]',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, PuiIconComponent, PuiToolbarComponent, PuiToolbarActionComponent],
    templateUrl: './guide-collections.html',
    styleUrl: './guide-collections.css',
    host: { 'aria-label': 'Collections', '[attr.data-layout]': 'layout()' },
})
export class GuideCollections {
    readonly sections = input.required<readonly Collection[]>();
    readonly layout = input.required<string>();
    readonly selected = input.required<string | null>();
    readonly example = input<Feature>();
    readonly expanded = model.required<string>();
    readonly selectedChange = output<string>();
}
