import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PUI_TABLE } from '@nexplore/practices-ui-tailwind';
import { ControlsDemo } from './controls-demo';
import { FeatureName, featureRoutes } from './features';
import { guidance } from './guidance';

const choices: FeatureName[] = ['Select', 'Radio button group', 'Combobox'];

@Component({
    selector: 'app-grid-table-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PUI_TABLE, RouterLink, ControlsDemo],
    host: { class: 'block min-w-0', style: 'container-type: inline-size; --table-max-height: none' },
    styles: `
        @container (width < 520px) {
            .width-control {
                display: none;
            }
        }
        input {
            accent-color: var(--primary);
        }
        app-controls-demo {
            grid-template-columns: minmax(0, 1fr);
        }
    `,
    template: `
        <h2 class="text-lg font-medium">Choosing a single value</h2>
        <div class="text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-2 py-3">
            <span aria-live="polite">{{ descriptions[grid.lineCount()] }}</span>
            <label class="width-control flex items-center gap-2">
                Table width
                <input
                    #slider
                    type="range"
                    [value]="width()"
                    [attr.aria-valuetext]="grid.containerWidth() + ' px'"
                    (input)="width.set(slider.valueAsNumber)"
                />
                <span class="tabular-nums">{{ grid.containerWidth() }} px</span>
            </label>
        </div>
        <div>
            <pui-grid-table
                #grid="puiGridTable"
                label="Single choice controls"
                [data]="rows"
                [rowId]="rowId"
                class="max-w-full"
                [style.width]="'calc(300px + (100% - 300px) * ' + width() / 100 + ')'"
            >
                <pui-row-layout header="hidden" columns="minmax(0, 1fr)" areas="'name' 'use' 'avoid' 'example'" />
                <pui-row-layout
                    minWidth="520"
                    header="hidden"
                    columns="minmax(0, 1fr) minmax(17rem, 1fr)"
                    areas="'name name' 'use example' 'avoid example'"
                />
                <pui-row-layout
                    minWidth="760"
                    header="hidden"
                    columns="minmax(0, 1fr) minmax(0, 1fr) minmax(17rem, 1fr)"
                    areas="'name name example' 'use avoid example'"
                />
                <pui-column name="name" label="Control">
                    <a
                        *puiCell="let item of rows"
                        [routerLink]="item.route"
                        class="text-primary font-medium hover:underline"
                        >{{ item.name }}</a
                    >
                </pui-column>
                <pui-column name="use" label="Best fit">
                    <div *puiCell="let item of rows" class="text-sm">
                        <span class="text-muted-foreground block">Best fit</span>{{ item.use }}
                    </div>
                </pui-column>
                <pui-column name="avoid" label="Avoid">
                    <div *puiCell="let item of rows" class="text-sm">
                        <span class="text-muted-foreground block">Avoid</span>{{ item.avoid }}
                    </div>
                </pui-column>
                <pui-column name="example" label="Example">
                    <app-controls-demo
                        *puiCell="let item of rows"
                        [preview]="item.route.slice(1)"
                        class="rounded-surface-md bg-muted p-2"
                    />
                </pui-column>
            </pui-grid-table>
        </div>
    `,
})
export class GridTableDemo {
    readonly width = signal(100);
    readonly rows = choices.map((name) => ({ name, route: featureRoutes.get(name)!, ...guidance[name] }));
    readonly rowId = (item: { name: string }) => item.name;
    readonly descriptions: Record<number, string> = {
        2: 'The name spans two columns. The example spans both rows.',
        3: 'The name spans the full width. The example sits beside both notes.',
        4: 'All four cells stack in reading order.',
    };
}
