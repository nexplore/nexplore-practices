/**
 * Tailwind plugin that renders the `scale-*`, `scale-x-*` and `scale-y-*` utilities as in Tailwind 3 (12.x): with
 * `transform` instead of the `scale` property of Tailwind 4.
 *
 * Chromium rasterizes the text of an element scaled with the `scale` property differently than with `transform`, e.g.
 * focused and hovered buttons (`hover:scale-105`) look bolder. Applications should look the same after the update.
 *
 * Tailwind emits these utilities next to its own ones without a fixed order, so `scale: none` is important. The values
 * are the ones of Tailwind 3; other integers (e.g. `scale-120`) and arbitrary values (e.g. `scale-[1.2]`) are supported. Negative values (`-scale-*`),
 * `scale-z-*` and `scale-3d` keep the Tailwind 4 behaviour and must not be combined with these utilities on the same
 * element (like in Tailwind 3, which had neither of them).
 *
 * `scale-none` resets the scale variables, so that e.g. `hover:scale-105 disabled:scale-none` does not scale.
 *
 * Limitation: Tailwind 4 emits `skew-*` and `rotate-x/y/z-*` after these utilities and sets `transform` without the
 * scale. Without a variant on the same element (e.g. `skew-x-6 scale-105`) the scale is lost; with a variant on the scale
 * (e.g. `skew-x-6 hover:scale-105`) both apply.
 */
const values = {
    0: '0',
    50: '.5',
    75: '.75',
    90: '.9',
    95: '.95',
    100: '1',
    105: '1.05',
    110: '1.1',
    125: '1.25',
    150: '1.5',
    // Any other integer, like Tailwind 4 (e.g. `scale-120`)
    __BARE_VALUE__: (value) => (/^\d+$/.test(value.value) ? `${value.value}%` : null),
};

// Composed with the transform variables of Tailwind 4 (rotate-x/y/z, skew-x/y), so that e.g. `skew-x-6 hover:scale-105`
// keeps the skew as in Tailwind 3. `translate-*` and `rotate-*` use their own properties and are applied as well.
const transform = {
    scale: 'none !important',
    transform:
        'var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,) scaleX(var(--tw-scale-x, 1)) scaleY(var(--tw-scale-y, 1))',
};

module.exports = function () {
    return function ({ addUtilities, matchUtilities }) {
        // Tailwind's own `scale-none` only sets `scale: none`, which does not reset the `transform` below.
        addUtilities({ '.scale-none': { '--tw-scale-x': '1', '--tw-scale-y': '1' } });
        matchUtilities(
            {
                scale: (value) => ({ '--tw-scale-x': value, '--tw-scale-y': value, ...transform }),
                'scale-x': (value) => ({ '--tw-scale-x': value, ...transform }),
                'scale-y': (value) => ({ '--tw-scale-y': value, ...transform }),
            },
            { values, type: ['number', 'percentage'] }
        );
    };
};
