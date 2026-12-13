import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, numberAttribute } from '@angular/core';

/** Bounds of a named area in grid lines (1-based, end exclusive) */
export interface PuiAreaBounds {
    readonly rowStart: number;
    readonly rowEnd: number;
    readonly colStart: number;
    readonly colEnd: number;
}

export interface PuiParsedAreas {
    /** Number of grid tracks (columns of the template) */
    readonly trackCount: number;
    /** Number of lines a row spans */
    readonly lineCount: number;
    readonly areas: ReadonlyMap<string, PuiAreaBounds>;
}

/**
 * Parses a `grid-template-areas` value (`"'name age' 'notes notes'"`, or lines separated by `|`) into the bounds of
 * each named area. `.` marks an empty cell.
 */
export function parseGridAreas(value: string): PuiParsedAreas {
    const quoted = [...value.matchAll(/'([^']*)'|"([^"]*)"/g)].map((match) => (match[1] ?? match[2]).trim());
    const lines = (quoted.length ? quoted : value.split('|'))
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => line.split(/\s+/));
    const areas = new Map<string, { rowStart: number; rowEnd: number; colStart: number; colEnd: number }>();
    lines.forEach((cells, row) =>
        cells.forEach((name, col) => {
            if (/^\.+$/.test(name)) return;
            const bounds = areas.get(name);
            if (!bounds) {
                areas.set(name, { rowStart: row + 1, rowEnd: row + 2, colStart: col + 1, colEnd: col + 2 });
                return;
            }
            bounds.rowStart = Math.min(bounds.rowStart, row + 1);
            bounds.rowEnd = Math.max(bounds.rowEnd, row + 2);
            bounds.colStart = Math.min(bounds.colStart, col + 1);
            bounds.colEnd = Math.max(bounds.colEnd, col + 2);
        }),
    );
    return { trackCount: Math.max(0, ...lines.map((cells) => cells.length)), lineCount: lines.length, areas };
}

/** Splits a track list (`'2fr minmax(8rem, 1fr) auto'`) into its tracks */
export function splitTracks(value: string): string[] {
    const tracks: string[] = [];
    let depth = 0;
    let current = '';
    for (const char of value.trim()) {
        if (char === '(') depth++;
        if (char === ')') depth--;
        if (/\s/.test(char) && depth === 0) {
            if (current) tracks.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    if (current) tracks.push(current);
    return tracks;
}

/**
 * Row template of a `pui-grid-table`: places the cells of every row (and the header cells) in named grid areas,
 * so a row can span several lines and cells can span tracks. Areas are named after the column names (`selection`
 * and `actions` for the selection and actions columns); columns missing in the areas are not shown in this layout.
 *
 * Several row layouts make the table responsive: the one with the largest `minWidth` that fits the width of the
 * table is used, e.g. a table-like layout when wide and stacked cards when narrow.
 *
 * ```html
 * <pui-row-layout areas="'name age city' 'notes notes notes'" columns="2fr 1fr 1fr" />
 * <pui-row-layout areas="'name age' 'city city'" header="hidden" labels />
 * ```
 */
@Component({
    selector: 'pui-row-layout',
    template: '',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-row-layout' },
})
export class PuiRowLayoutComponent {
    /** Named areas of a row, like `grid-template-areas` */
    readonly areas = input.required<string>();
    /** Track sizes, like `grid-template-columns`; default: the size of the column in each single-track area */
    readonly columns = input<string | undefined>(undefined);
    /** Smallest width of the table in pixels for this layout */
    readonly minWidth = input(0, { transform: numberAttribute });
    /** `hidden` hides the header row visually (it stays available to assistive technology) */
    readonly header = input<'visible' | 'hidden'>('visible');
    /** Shows the column label inside each cell, e.g. for stacked card layouts */
    readonly labels = input(false, { transform: booleanAttribute });

    readonly parsed = computed(() => parseGridAreas(this.areas()));
}
