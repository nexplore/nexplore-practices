import { Provider } from '@angular/core';
import { provideIcons, PuiBuiltInIconName } from '@nexplore/practices-ui-tailwind';

/**
 * Neutral default icon pack based on Lucide (https://lucide.dev, ISC License).
 *
 * All icons are 24x24 stroke-based SVGs using `currentColor` so theme color tokens apply automatically.
 * Each icon is exported individually for fine-grained tree-shaking, or use `provideLucideIcons()`
 * to register the complete set of icons referenced by `@nexplore/practices-ui-tailwind`.
 */
const SVG_OPEN =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
const SVG_CLOSE = '</svg>';

export const LUCIDE_ICON_COPY = `${SVG_OPEN}<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_RETRY = `${SVG_OPEN}<path d="M3 5v5h5M21 19v-5h-5M3.5 10a9 9 0 0 1 16-3m1 7a9 9 0 0 1-16 3"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_PANEL_DOCK = `${SVG_OPEN}<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M14 4v16"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_PANEL_FLOAT = `${SVG_OPEN}<path d="M6 19H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2"/><rect x="9" y="10" width="13" height="11" rx="2"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_STOP = `${SVG_OPEN}<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/>${SVG_CLOSE}`;

export const LUCIDE_ICON_CHEVRON_DOWN = `${SVG_OPEN}<path d="m6 9 6 6 6-6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHEVRON_RIGHT = `${SVG_OPEN}<path d="m9 18 6-6-6-6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHEVRON_LEFT = `${SVG_OPEN}<path d="m15 18-6-6 6-6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHEVRON_UP = `${SVG_OPEN}<path d="m18 15-6-6-6 6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHEVRONS_LEFT = `${SVG_OPEN}<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHEVRONS_RIGHT = `${SVG_OPEN}<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_ARROW_RIGHT = `${SVG_OPEN}<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_ARROW_LEFT = `${SVG_OPEN}<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>${SVG_CLOSE}`;

export const LUCIDE_ICON_SORT_ASC = `${SVG_OPEN}<path d="m18 15-6-6-6 6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_SORT_DESC = `${SVG_OPEN}<path d="m6 9 6 6 6-6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_SORT_NONE = `${SVG_OPEN}<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>${SVG_CLOSE}`;

export const LUCIDE_ICON_CLOSE = `${SVG_OPEN}<path d="M18 6 6 18"/><path d="m6 6 12 12"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CHECK = `${SVG_OPEN}<path d="M20 6 9 17l-5-5"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_MINUS = `${SVG_OPEN}<path d="M5 12h14"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_SEARCH = `${SVG_OPEN}<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CALENDAR = `${SVG_OPEN}<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_CALENDAR_TODAY = `${SVG_OPEN}<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_MENU = `${SVG_OPEN}<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_MORE = `${SVG_OPEN}<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_HOME = `${SVG_OPEN}<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_UPLOAD = `${SVG_OPEN}<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_DOWNLOAD = `${SVG_OPEN}<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_EDIT = `${SVG_OPEN}<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_FILE = `${SVG_OPEN}<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_LOGIN = `${SVG_OPEN}<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_LOGOUT = `${SVG_OPEN}<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_EXTERNAL_LINK = `${SVG_OPEN}<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_EXPAND = `${SVG_OPEN}<path d="M9 3H3v6M15 3h6v6M3 15v6h6m6 0h6v-6"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_RESIZE_HANDLE = `${SVG_OPEN}<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>${SVG_CLOSE}`;

export const LUCIDE_ICON_PIN = `${SVG_OPEN}<path d="m15 3 6 6-2 1-4 5v4L5 9h4l5-4zM10 14l-7 7"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_SPINNER =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
export const LUCIDE_ICON_INFO = `${SVG_OPEN}<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_WARNING = `${SVG_OPEN}<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_ERROR = `${SVG_OPEN}<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>${SVG_CLOSE}`;
export const LUCIDE_ICON_SUCCESS = `${SVG_OPEN}<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>${SVG_CLOSE}`;

/** Complete Lucide icon map covering every semantic icon name used by `@nexplore/practices-ui-tailwind`. */
export const LUCIDE_ICONS: Readonly<Record<PuiBuiltInIconName, string>> = {
    'chevron-down': LUCIDE_ICON_CHEVRON_DOWN,
    'chevron-right': LUCIDE_ICON_CHEVRON_RIGHT,
    'chevron-left': LUCIDE_ICON_CHEVRON_LEFT,
    'chevron-up': LUCIDE_ICON_CHEVRON_UP,
    'chevrons-left': LUCIDE_ICON_CHEVRONS_LEFT,
    'chevrons-right': LUCIDE_ICON_CHEVRONS_RIGHT,
    'arrow-right': LUCIDE_ICON_ARROW_RIGHT,
    'arrow-left': LUCIDE_ICON_ARROW_LEFT,
    'sort-asc': LUCIDE_ICON_SORT_ASC,
    'sort-desc': LUCIDE_ICON_SORT_DESC,
    'sort-none': LUCIDE_ICON_SORT_NONE,
    close: LUCIDE_ICON_CLOSE,
    check: LUCIDE_ICON_CHECK,
    minus: LUCIDE_ICON_MINUS,
    search: LUCIDE_ICON_SEARCH,
    calendar: LUCIDE_ICON_CALENDAR,
    'calendar-today': LUCIDE_ICON_CALENDAR_TODAY,
    menu: LUCIDE_ICON_MENU,
    more: LUCIDE_ICON_MORE,
    pin: LUCIDE_ICON_PIN,
    home: LUCIDE_ICON_HOME,
    upload: LUCIDE_ICON_UPLOAD,
    download: LUCIDE_ICON_DOWNLOAD,
    edit: LUCIDE_ICON_EDIT,
    file: LUCIDE_ICON_FILE,
    login: LUCIDE_ICON_LOGIN,
    logout: LUCIDE_ICON_LOGOUT,
    'external-link': LUCIDE_ICON_EXTERNAL_LINK,
    expand: LUCIDE_ICON_EXPAND,
    copy: LUCIDE_ICON_COPY,
    retry: LUCIDE_ICON_RETRY,
    'panel-dock': LUCIDE_ICON_PANEL_DOCK,
    'panel-float': LUCIDE_ICON_PANEL_FLOAT,
    stop: LUCIDE_ICON_STOP,
    'resize-handle': LUCIDE_ICON_RESIZE_HANDLE,
    spinner: LUCIDE_ICON_SPINNER,
    info: LUCIDE_ICON_INFO,
    warning: LUCIDE_ICON_WARNING,
    error: LUCIDE_ICON_ERROR,
    success: LUCIDE_ICON_SUCCESS,
};

/** Registers the neutral Lucide icon pack at the current injector (app root, route, or component subtree). */
export function provideLucideIcons(): Provider[] {
    return provideIcons(LUCIDE_ICONS);
}
