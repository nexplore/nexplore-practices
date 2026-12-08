/**
 * Host classes of the table elements. The display (`table-cell`, `table-row`) is not part of them: the components set it in their
 * styles (`@layer components`), so that utilities like `hidden` on the host override it.
 */
export class ClassNames {
    static readonly TABLE_COLUMN = 'group border-b p-3 leading-tight font-medium align-bottom';
    static readonly TABLE_CELL =
        'border-dark-gray-68 p-3 leading-tight group-last-of-type:border-b-black align-middle overflow-hidden text-ellipsis';
    static readonly TABLE_ROW = 'group font-light';
}
