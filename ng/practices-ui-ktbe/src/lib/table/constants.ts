/**
 * Host classes of the table elements. The display (`table-cell`, `table-row`) is not part of them: the components set it in their
 * styles (`@layer components`), so that utilities like `hidden` on the host override it. `puibe-table-cell` is a marker class of
 * the `puibeTableCell` directive: the KTBE preset sets its display as a base rule, which also applies when the directive is used
 * as a host directive (a directive has no styles of its own).
 */
export class ClassNames {
    public static readonly TABLE_COLUMN = 'group border-b p-3 leading-tight font-medium align-bottom';
    public static readonly TABLE_CELL =
        'puibe-table-cell border-dark-gray-68 p-3 leading-tight group-last-of-type:border-b-black align-middle overflow-hidden text-ellipsis';
    public static readonly TABLE_ROW = 'group font-light';
}
