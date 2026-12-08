/**
 * Tailwind plugin providing the `arrowtip-*` utilities (the small triangular arrow tips of the flyout).
 * The arrow tips are configured in the `tooltipArrows` theme section of tailwind.config.cjs.
 *
 * Note: Tailwind 4 only generates a utility whose class name matches the selector key (e.g. `.arrowtip-top`),
 * so every direction is registered as its own entry instead of the nested `&-top` syntax used with Tailwind 3.
 *
 * The `:before` / `:after` rules are registered with `addBase`: Tailwind 4 nests the pseudo-element rules of a plugin
 * utility (`&:before`), and critical CSS inlining of production builds (e.g. Angular's) cannot read nested selectors.
 * Base rules keep their flat selectors. Therefore the arrow only shows with the plain class, not with a variant (`md:arrowtip-top`).
 */
module.exports = function () {
    return function ({ addBase, addUtilities, theme }) {
        const utilities = {};
        const pseudoElements = {};

        for (const [key, { borderColor, backgroundColor, size, offset, borderWidth }] of Object.entries(
            theme('tooltipArrows')
        )) {
            const offsetValue = typeof offset === 'number' ? offset + 'px' : offset;
            const offsetExpr = `var(--tw-arrowtip-offset, ${offsetValue})`;
            const transparent = `${size}px solid transparent`;
            const outerDistance = `-${size * 2}px`;
            const innerDistance = `-${2 * size - borderWidth}px`;

            const arrowTip = (className, borderSide, placement) => {
                utilities[className] = {
                    '--tw-arrowtip-offset': offsetValue,
                    '--tw-arrowtip-size': `${size}px`,
                    position: 'relative',
                };
                pseudoElements[`${className}:before, ${className}:after`] = {
                    content: '""',
                    position: 'absolute',
                    ...placement(outerDistance),
                    borderTop: transparent,
                    borderRight: transparent,
                    borderBottom: transparent,
                    borderLeft: transparent,
                    [borderSide]: `${size}px solid ${borderColor}`,
                };
                pseudoElements[`${className}:after`] = {
                    [borderSide]: `${size}px solid ${backgroundColor}`,
                    ...placement(innerDistance),
                };
            };

            arrowTip(`.${key}-top`, 'borderBottom', (distance) => ({ left: offsetExpr, top: distance }));
            arrowTip(`.${key}-right`, 'borderLeft', (distance) => ({ top: offsetExpr, right: distance }));
            arrowTip(`.${key}-bottom`, 'borderTop', (distance) => ({ left: offsetExpr, bottom: distance }));
            arrowTip(`.${key}-left`, 'borderRight', (distance) => ({ top: offsetExpr, left: distance }));
        }

        addUtilities(utilities);
        addBase(pseudoElements);
    };
};
