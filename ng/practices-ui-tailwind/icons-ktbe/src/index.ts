import { Provider } from '@angular/core';
import { provideIcons, PuiBuiltInIconName } from '@nexplore/practices-ui-tailwind';

export const KTBE_ICON_COPY =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg>';
export const KTBE_ICON_RETRY =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 5v5h5M21 19v-5h-5M3.5 10a9 9 0 0 1 16-3m1 7a9 9 0 0 1-16 3"/></svg>';
export const KTBE_ICON_PANEL_DOCK =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M14 4v16"/></svg>';
export const KTBE_ICON_PANEL_FLOAT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6 19H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2"/><rect x="9" y="10" width="13" height="11" rx="2"/></svg>';
export const KTBE_ICON_STOP =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/></svg>';

/**
 * Optional KTBE icon pack for `@nexplore/practices-ui-tailwind`.
 *
 * Moved out of the library core into a dedicated secondary entry point so applications that
 * use a different icon set never pay for KTBE SVG markup in their bundles.
 */
export const KTBE_ICON_CHEVRON_DOWN =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 8" fill="currentColor"><path d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/></svg>';

export const KTBE_ICON_CHEVRON_RIGHT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" fill="currentColor"><path d="M11.4,17.3c-0.3-0.3-0.3-0.8,0-1.1l6.2-6.2l-6.2-6.2c-0.3-0.3-0.3-0.8,0-1.1s0.7-0.3,1,0l6.7,6.7c0.1,0.1,0.2,0.3,0.2,0.5s-0.1,0.4-0.2,0.5l-6.6,6.9C12.2,17.6,11.7,17.6,11.4,17.3z"/></svg>';

export const KTBE_ICON_CHEVRON_LEFT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" fill="currentColor"><path transform="rotate(180 15 10)" d="M11.4,17.3c-0.3-0.3-0.3-0.8,0-1.1l6.2-6.2l-6.2-6.2c-0.3-0.3-0.3-0.8,0-1.1s0.7-0.3,1,0l6.7,6.7c0.1,0.1,0.2,0.3,0.2,0.5s-0.1,0.4-0.2,0.5l-6.6,6.9C12.2,17.6,11.7,17.6,11.4,17.3z"/></svg>';

export const KTBE_ICON_CHEVRON_UP =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 8" fill="currentColor"><path transform="rotate(180 6 4)" d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/></svg>';

export const KTBE_ICON_CHEVRONS_LEFT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 11" fill="currentColor"><g transform="rotate(90 6 5.5)"><path d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/><path d="M11,9L6,9L1,9L1,10L6,10l5,0L11,9z"/></g></svg>';

export const KTBE_ICON_CHEVRONS_RIGHT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 11" fill="currentColor"><g transform="rotate(-90 6 5.5)"><path d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/><path d="M11,9L6,9L1,9L1,10L6,10l5,0L11,9z"/></g></svg>';

export const KTBE_ICON_ARROW_RIGHT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24" fill="currentColor"><path d="M21,2.2c-0.4-0.4-1-0.4-1.4-0.1c-0.4,0.4-0.4,1-0.1,1.4l0,0l7.4,7.4H2.6c-0.6,0-1,0.4-1,1l0,0c0,0.6,0.5,1,1,1l0,0h24.3l-7.4,7.4c-0.4,0.4-0.4,1,0,1.5c0.4,0.4,1,0.4,1.4,0l0,0l9.1-9.1c0.4-0.4,0.4-1,0-1.4l0,0L21,2.2z"/></svg>';

export const KTBE_ICON_ARROW_LEFT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24" fill="currentColor"><path d="M11,21.8c0.4,0.4,1,0.4,1.4,0.1s0.4-1,0.1-1.4l0,0L5.1,13h24.3c0.6,0,1-0.4,1-1c0-0.6-0.5-1-1-1H5.1l7.4-7.4c0.4-0.4,0.4-1,0-1.5c-0.4-0.4-1-0.4-1.4,0l-9.1,9.1c-0.4,0.4-0.4,1,0,1.4L11,21.8z"/></svg>';

export const KTBE_ICON_SORT_ASC =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 8" fill="currentColor"><path transform="rotate(180 6 4)" d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/></svg>';

export const KTBE_ICON_SORT_DESC =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 8" fill="currentColor"><path d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/></svg>';

export const KTBE_ICON_SORT_NONE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 16" fill="currentColor"><path d="M10.7,9.9L6,14.7L1.3,9.9L0.6,10.6L6,16.1l5.4-5.5L10.7,9.9z"/><path transform="rotate(180 6 3.5)" d="M10.7,0.9L6,5.7L1.3,0.9L0.6,1.6L6,7.1l5.4-5.5L10.7,0.9z"/></svg>';

export const KTBE_ICON_CLOSE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M17.8 0.8L10 8.6L2.2 0.8L0.8 2.2L8.6 10L0.8 17.8L2.2 19.2L10 11.4L17.8 19.2L19.2 17.8L11.4 10L19.2 2.2L17.8 0.8Z"/></svg>';

export const KTBE_ICON_CHECK =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M13.5 3.9L6.4 11L2.9 7.5L1.8 8.6L6.4 13.2L14.6 5L13.5 3.9Z"/></svg>';

export const KTBE_ICON_MINUS =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="7" width="12" height="2" rx="1"/></svg>';

export const KTBE_ICON_SEARCH =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 368 368" fill="currentColor"><path d="M296.7,272.4L236.3,212c24.8-34.8,21.6-83.3-9.5-114.5c-34.8-34.8-91.2-34.8-125.9,0s-34.8,91.2,0,125.9c31.2,31.2,79.7,34.3,114.5,9.5l60.4,60.4c5.8,5.8,15.2,5.8,21,0C302.5,287.6,302.5,278.2,296.7,272.4z M121.8,202.4c-23.2-23.2-23.2-60.8,0-84s60.8-23.2,84,0s23.2,60.8,0,84S145,225.6,121.8,202.4z"/></svg>';

export const KTBE_ICON_CALENDAR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29.121 29.121" fill="currentColor"><g><path d="M21.706,6.146c1.116,0,2.02-0.898,2.02-2.016V2.02c0-1.119-0.903-2.02-2.02-2.02s-2.019,0.9-2.019,2.02v2.111C19.688,5.248,20.59,6.146,21.706,6.146z"/><path d="M28.882,3.494h-4.066v1.027c0,1.695-1.377,3.076-3.075,3.076c-1.7,0-3.074-1.381-3.074-3.076V3.494h-8.205v1.027c0,1.695-1.379,3.076-3.076,3.076s-3.075-1.38-3.075-3.076V3.494L0.208,3.443v25.678H2.26h24.604l2.049-0.006L28.882,3.494z M26.862,27.076H2.26V10.672h24.604v16.404H26.862z"/><path d="M7.354,6.146c1.116,0,2.021-0.898,2.021-2.016V2.02C9.375,0.9,8.47,0,7.354,0S5.336,0.9,5.336,2.02v2.111C5.336,5.248,6.237,6.146,7.354,6.146z"/><rect x="10.468" y="12.873" width="3.231" height="2.852"/><rect x="15.692" y="12.873" width="3.234" height="2.852"/><rect x="20.537" y="12.873" width="3.231" height="2.852"/><rect x="10.468" y="17.609" width="3.231" height="2.85"/><rect x="15.692" y="17.609" width="3.234" height="2.85"/><rect x="20.537" y="17.609" width="3.231" height="2.85"/><rect x="10.468" y="22.439" width="3.231" height="2.85"/><rect x="5.336" y="17.609" width="3.229" height="2.85"/><rect x="5.336" y="22.439" width="3.229" height="2.85"/><rect x="15.692" y="22.439" width="3.234" height="2.85"/><rect x="20.537" y="22.439" width="3.231" height="2.85"/></g></svg>';

export const KTBE_ICON_CALENDAR_TODAY =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29.121 29.121" fill="currentColor"><g><path d="M21.706,6.146c1.116,0,2.02-0.898,2.02-2.016V2.02c0-1.119-0.903-2.02-2.02-2.02s-2.019,0.9-2.019,2.02v2.111C19.688,5.248,20.59,6.146,21.706,6.146z"/><path d="M28.882,3.494h-4.066v1.027c0,1.695-1.377,3.076-3.075,3.076c-1.7,0-3.074-1.381-3.074-3.076V3.494h-8.205v1.027c0,1.695-1.379,3.076-3.076,3.076s-3.075-1.38-3.075-3.076V3.494L0.208,3.443v25.678H2.26h24.604l2.049-0.006L28.882,3.494z M26.862,27.076H2.26V10.672h24.604v16.404H26.862z"/><path d="M7.354,6.146c1.116,0,2.021-0.898,2.021-2.016V2.02C9.375,0.9,8.47,0,7.354,0S5.336,0.9,5.336,2.02v2.111C5.336,5.248,6.237,6.146,7.354,6.146z"/><rect x="10.468" y="17.609" width="3.231" height="2.85"/></g></svg>';

export const KTBE_ICON_MENU =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor"><g transform="translate(-206 -16)"><path d="M208.5,22.5h27c0.8,0,1.5,0.7,1.5,1.5s-0.7,1.5-1.5,1.5h-27c-0.8,0-1.5-0.7-1.5-1.5S207.7,22.5,208.5,22.5z"/><path d="M208.5,30.5h27c0.8,0,1.5,0.7,1.5,1.5s-0.7,1.5-1.5,1.5h-27c-0.8,0-1.5-0.7-1.5-1.5S207.7,30.5,208.5,30.5z"/><path d="M208.5,38.5h27c0.8,0,1.5,0.7,1.5,1.5s-0.7,1.5-1.5,1.5h-27c-0.8,0-1.5-0.7-1.5-1.5S207.7,38.5,208.5,38.5z"/></g></svg>';

export const KTBE_ICON_PIN =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M15 2l7 7-2 1-4 5v5l-5-5-8 7-1-1 7-8-5-5h5l5-4z"/></svg>';
export const KTBE_ICON_MORE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 0 24 24" fill="currentColor"><path d="M2.667 5.333A2.667 2.667 0 1 0 2.667 0a2.667 2.667 0 0 0 0 5.333Z"/><path d="M2.667 14.667a2.667 2.667 0 1 0 0-5.334 2.667 2.667 0 0 0 0 5.334Z"/><path d="M2.667 24a2.667 2.667 0 1 0 0-5.333A2.667 2.667 0 0 0 2.667 24Z"/></svg>';

export const KTBE_ICON_HOME =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M8.4,17v-4.9h3.3V17h4.1v-6.6h2.5L10,3l-8.2,7.4h2.5V17H8.4z"/></svg>';

export const KTBE_ICON_UPLOAD =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 59 59" fill="currentColor"><g transform="translate(-848 -1910)"><g transform="translate(-383 -881)"><path d="M64.546,337.1a2.024,2.024,0,0,1-2.024,2.024H42.258a2.024,2.024,0,0,1-2.024-2.024V326H38.2v11.1a4.056,4.056,0,0,0,4.053,4.053H62.517A4.056,4.056,0,0,0,66.57,337.1V326H64.546Z" transform="translate(1207.8 2493.622)"/><path d="M15.81,14.924a1.007,1.007,0,0,0-1.43,0L9.066,20.238V1.012a1.012,1.012,0,1,0-2.024,0V20.238L1.728,14.924A1.011,1.011,0,0,0,.3,16.354l6.993,6.988a.994.994,0,0,0,.768.286.994.994,0,0,0,.768-.286l6.988-6.988A1.012,1.012,0,0,0,15.81,14.924Z" transform="translate(1268.242 2828.63) rotate(180)"/></g></g></svg>';

export const KTBE_ICON_DOWNLOAD =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="currentColor"><path d="M25.188 23.215a1.2 1.2 0 01-1.2 1.2H12.014a1.2 1.2 0 01-1.2-1.2v-6.562h-1.2v6.562a2.4 2.4 0 002.4 2.4h11.975a2.4 2.4 0 002.4-2.4v-6.562h-1.2z"/><path d="M23.989 25.811H12.014a2.6 2.6 0 01-2.6-2.6v-6.758h1.6v6.762a1 1 0 001 1h11.978a1 1 0 001-1v-6.762h1.6v6.762a2.6 2.6 0 01-2.603 2.596zM9.814 16.853v6.362a2.2 2.2 0 002.2 2.2h11.975a2.2 2.2 0 002.2-2.2v-6.362h-.8v6.362a1.4 1.4 0 01-1.4 1.4H12.014a1.4 1.4 0 01-1.4-1.4v-6.362z"/><path d="M13.417 16.831a.6.6 0 01.845 0l3.141 3.142V8.607a.6.6 0 111.2 0v11.366l3.138-3.142a.6.6 0 01.844.847l-4.138 4.13a.588.588 0 01-.45.17.588.588 0 01-.45-.17l-4.135-4.13a.6.6 0 01.005-.847z"/><path d="M18.038 22.178h-.08a.783.783 0 01-.555-.228l-4.132-4.132a.8.8 0 011.133-1.128l2.8 2.8V8.607a.8.8 0 111.6 0V19.49l2.8-2.8a.8.8 0 011.127 1.123l-4.138 4.136a.783.783 0 01-.555.229zm-.04-.4h.013a.386.386 0 00.3-.112l4.13-4.128a.4.4 0 00-.561-.56l-3.48 3.48V8.607a.4.4 0 10-.8 0v11.848l-3.48-3.482a.4.4 0 00-.566.563l4.131 4.13a.386.386 0 00.299.112z"/></svg>';

export const KTBE_ICON_EDIT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 25" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M11.1065 4.83807H5.13362C3.96936 4.83807 3.02554 5.78189 3.02554 6.94615V18.8919C3.02554 20.0562 3.96936 21 5.13362 21H17.0794C18.2437 21 19.1875 20.0562 19.1875 18.8919V12.919H17.7821V18.8919C17.7821 19.28 17.4675 19.5946 17.0794 19.5946H5.13362C4.74553 19.5946 4.43093 19.28 4.43093 18.8919V6.94615C4.43093 6.55806 4.74554 6.24345 5.13362 6.24345H11.1065V4.83807Z"/><path d="M16.2659 4.53895L19.4611 7.73409L11.7927 15.4024L8.59759 12.2073L16.2659 4.53895Z"/><path d="M16.9049 3.89992L20.1001 7.09506L20.7326 6.46252C21.0891 6.10601 21.0891 5.528 20.7326 5.17149L18.8285 3.26738C18.472 2.91087 17.894 2.91087 17.5375 3.26738L16.9049 3.89992Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M7 17L11.7927 15.4024L8.59759 12.2073L7 17ZM9.16117 15.327L10.1197 15.0075L8.99251 13.8803L8.673 14.8388L9.16117 15.327Z"/></svg>';

export const KTBE_ICON_FILE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 25" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M11.5 10C11.5 10.8284 12.1716 11.5 13 11.5H17.5V20H6.5V5.5H11.5V10ZM13 10V6.06066L16.9393 10H13ZM19 10V20.5C19 21.0523 18.5523 21.5 18 21.5H6C5.44772 21.5 5 21.0523 5 20.5V5C5 4.44772 5.44772 4 6 4H12H13H13.0607L19 9.93934V10Z"/><path d="M7.33334 13.3333H16.6667V14.5H7.33334V13.3333Z"/><path d="M7.33334 15.6667H12.3333V16.8333H7.33334V15.6667Z"/></svg>';

export const KTBE_ICON_LOGIN =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 14" fill="currentColor"><path d="M10.5,10.1c-0.2,0.2-0.2,0.5,0,0.7c0.2,0.2,0.5,0.2,0.7,0l3.4-3.4c0.2-0.2,0.2-0.5,0-0.8l-3.4-3.4c-0.2-0.2-0.5-0.2-0.7,0c-0.2,0.2-0.2,0.5,0,0.7l2.6,2.6H2.4C2.1,6.5,1.9,6.7,1.9,7s0.2,0.5,0.5,0.5h10.8L10.5,10.1z M16.1,0H8.3c-1.1,0-2,0.9-2,2v2h1V2c0-0.6,0.4-1,1-1h7.8c0.6,0,1,0.4,1,1v10c0,0.6-0.4,1-1,1H8.3c-0.6,0-1-0.4-1-1v-2h-1v2c0,1.1,0.9,2,2,2h7.8c1.1,0,2-0.9,2-2V2C18.1,0.9,17.2,0,16.1,0z"/></svg>';

export const KTBE_ICON_LOGOUT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 14" fill="currentColor"><g transform="translate(-171.027 52.197) rotate(180)"><g transform="translate(-188.324 38.2)"><path d="M2.9,3.9c0.2-0.2,0.2-0.5,0-0.7C2.7,3,2.4,3,2.2,3.1l-3.4,3.5C-1.3,6.7-1.4,6.8-1.4,7c0,0.1,0,0.3,0.1,0.4l3.4,3.4c0.2,0.2,0.5,0.2,0.7,0c0.2-0.2,0.2-0.5,0-0.7L0.3,7.5h10.8c0.3,0,0.5-0.2,0.5-0.5s-0.2-0.5-0.5-0.5H0.3L2.9,3.9z M13.9,0H7.6c-1.1,0-2,0.9-2,2v2h1V2c0-0.6,0.4-1,1-1h6.4c0.6,0,1,0.4,1,1v10c0,0.6-0.4,1-1,1H7.6c-0.6,0-1-0.4-1-1v-2h-1v2c0,1.1,0.9,2,2,2h6.4c1.1,0,2-0.9,2-2V2C15.9,0.9,15.1,0,13.9,0z"/></g></g></svg>';

export const KTBE_ICON_EXTERNAL_LINK =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M11 2h7v7h-1.5V4.56L9.03 12.03l-1.06-1.06L15.44 3.5H11V2ZM3 5h5v1.5H4.5v9h9V12H15v5H3V5Z"/></svg>';

export const KTBE_ICON_EXPAND =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4"/></svg>';

export const KTBE_ICON_RESIZE_HANDLE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><circle cx="6" cy="4" r="1.2"/><circle cx="6" cy="8" r="1.2"/><circle cx="6" cy="12" r="1.2"/><circle cx="10" cy="4" r="1.2"/><circle cx="10" cy="8" r="1.2"/><circle cx="10" cy="12" r="1.2"/></svg>';

export const KTBE_ICON_SPINNER =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="currentColor">' +
    '<g transform="translate(82,50)"><circle cx="0" cy="0" r="6" fill-opacity="1"><animateTransform attributeName="transform" type="scale" begin="-0.857s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.857s"/></circle></g>' +
    '<g transform="translate(69.95,75.02)"><circle cx="0" cy="0" r="6" fill-opacity="0.857"><animateTransform attributeName="transform" type="scale" begin="-0.714s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.714s"/></circle></g>' +
    '<g transform="translate(42.88,81.20)"><circle cx="0" cy="0" r="6" fill-opacity="0.714"><animateTransform attributeName="transform" type="scale" begin="-0.571s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.571s"/></circle></g>' +
    '<g transform="translate(21.17,63.88)"><circle cx="0" cy="0" r="6" fill-opacity="0.571"><animateTransform attributeName="transform" type="scale" begin="-0.429s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.429s"/></circle></g>' +
    '<g transform="translate(21.17,36.12)"><circle cx="0" cy="0" r="6" fill-opacity="0.429"><animateTransform attributeName="transform" type="scale" begin="-0.286s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.286s"/></circle></g>' +
    '<g transform="translate(42.88,18.80)"><circle cx="0" cy="0" r="6" fill-opacity="0.286"><animateTransform attributeName="transform" type="scale" begin="-0.143s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="-0.143s"/></circle></g>' +
    '<g transform="translate(69.95,24.98)"><circle cx="0" cy="0" r="6" fill-opacity="0.143"><animateTransform attributeName="transform" type="scale" begin="0s" values="1.54 1.54;1 1" keyTimes="0;1" dur="1s" repeatCount="indefinite"/><animate attributeName="fill-opacity" keyTimes="0;1" dur="1s" repeatCount="indefinite" values="1;0" begin="0s"/></circle></g>' +
    '</svg>';

export const KTBE_ICON_INFO =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z"/></svg>';

export const KTBE_ICON_WARNING =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4.731 21.563" fill="currentColor"><path d="M5.933-6.548H2.417l-.5-14.78H6.431ZM4.175-4.233A2.372,2.372,0,0,1,5.9-3.6a2.143,2.143,0,0,1,.652,1.611A2.126,2.126,0,0,1,5.9-.4a2.372,2.372,0,0,1-1.721.63A2.352,2.352,0,0,1,2.468-.4a2.126,2.126,0,0,1-.652-1.6,2.149,2.149,0,0,1,.652-1.6A2.337,2.337,0,0,1,4.175-4.233Z" transform="translate(-1.816 21.328)"/></svg>';

export const KTBE_ICON_ERROR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31 31" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M15.5 0a15.5 15.5 0 1 0 0 31 15.5 15.5 0 0 0 0-31Zm1.3 18.04h-2.45l-.27-12.04h3l-.28 12.04Zm-2.8 4.68a1.51 1.51 0 0 1 .43-1.11 1.59 1.59 0 0 1 1.19-.44c.47 0 .87.15 1.18.44.29.3.44.67.44 1.11 0 .41-.14.77-.42 1.08a1.59 1.59 0 0 1-1.2.43 1.59 1.59 0 0 1-1.19-.43 1.49 1.49 0 0 1-.43-1.08Z"/></svg>';

export const KTBE_ICON_SUCCESS =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 17" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M8 16.5a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.35-10.57L6.81 10.47 4.68 8.35a.65.65 0 0 0-.92.92l2.42 2.42a.65.65 0 0 0 .92 0l4.83-4.83a.65.65 0 0 0-.58-.93Z"/></svg>';

/** Complete KTBE icon map covering every semantic icon name used by `@nexplore/practices-ui-tailwind`. */
export const KTBE_ICONS: Readonly<Record<PuiBuiltInIconName, string>> = {
    'chevron-down': KTBE_ICON_CHEVRON_DOWN,
    'chevron-right': KTBE_ICON_CHEVRON_RIGHT,
    'chevron-left': KTBE_ICON_CHEVRON_LEFT,
    'chevron-up': KTBE_ICON_CHEVRON_UP,
    'chevrons-left': KTBE_ICON_CHEVRONS_LEFT,
    'chevrons-right': KTBE_ICON_CHEVRONS_RIGHT,
    'arrow-right': KTBE_ICON_ARROW_RIGHT,
    'arrow-left': KTBE_ICON_ARROW_LEFT,
    'sort-asc': KTBE_ICON_SORT_ASC,
    'sort-desc': KTBE_ICON_SORT_DESC,
    'sort-none': KTBE_ICON_SORT_NONE,
    close: KTBE_ICON_CLOSE,
    check: KTBE_ICON_CHECK,
    minus: KTBE_ICON_MINUS,
    search: KTBE_ICON_SEARCH,
    calendar: KTBE_ICON_CALENDAR,
    'calendar-today': KTBE_ICON_CALENDAR_TODAY,
    menu: KTBE_ICON_MENU,
    more: KTBE_ICON_MORE,
    pin: KTBE_ICON_PIN,
    home: KTBE_ICON_HOME,
    upload: KTBE_ICON_UPLOAD,
    download: KTBE_ICON_DOWNLOAD,
    edit: KTBE_ICON_EDIT,
    file: KTBE_ICON_FILE,
    login: KTBE_ICON_LOGIN,
    logout: KTBE_ICON_LOGOUT,
    'external-link': KTBE_ICON_EXTERNAL_LINK,
    expand: KTBE_ICON_EXPAND,
    copy: KTBE_ICON_COPY,
    retry: KTBE_ICON_RETRY,
    'panel-dock': KTBE_ICON_PANEL_DOCK,
    'panel-float': KTBE_ICON_PANEL_FLOAT,
    stop: KTBE_ICON_STOP,
    'resize-handle': KTBE_ICON_RESIZE_HANDLE,
    spinner: KTBE_ICON_SPINNER,
    info: KTBE_ICON_INFO,
    warning: KTBE_ICON_WARNING,
    error: KTBE_ICON_ERROR,
    success: KTBE_ICON_SUCCESS,
};

/** Registers the optional KTBE icon pack at the current injector (app root, route, or component subtree). */
export function provideKtbeIcons(): Provider[] {
    return provideIcons(KTBE_ICONS);
}
