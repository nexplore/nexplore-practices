export type CssSizeUnit = 'px' | 'em' | 'rem' | 'fr' | '%' | 'ch' | 'vw';
type CssSizeConstant = 'auto' | 'min-content' | 'max-content' | 'fit-content';
type CssSizeOrConstant = CssSizeConstant | `${number}${CssSizeUnit}`;

/**
 * A CSS track size for `grid-template-columns` (e.g. `'auto'`, `'1fr'`, `'8rem'`, `'minmax(8rem, 1fr)'`).
 */
export type CssGridSize = CssSizeOrConstant | `minmax(${CssSizeOrConstant}, ${CssSizeOrConstant})`;
