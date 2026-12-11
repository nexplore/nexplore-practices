# Building Blocks & Composable Shell Plan

Roadmap to decouple `@nexplore/practices-ui-tailwind` from single-product portal assumptions and turn it into a composable, general-purpose Angular 22 + Tailwind 4 UI toolkit covering common and specialized app shells, navigation, mobile, and power-user desktop workflows.

**Design principle (matching the 3-layer table architecture):**

1. **Headless state core** — pure signal state + feature/plugin contract (no DOM, no templates).
2. **Behavior directives** — bind features to the DOM where they semantically act (focus, keyboard, gestures, resize, pinning, responsive transitions).
3. **Real layout & primitive components** — only where meaningful DOM is owned. Composable layouts instead of giant mode switches; product-specific compositions move to optional packs (same pattern as `@nexplore/practices-ui-tailwind/icons-*`).

---

## 1. Product-Specific Audit

| Current Artifact | Product-Specific Assumption | Target Generic Primitive |
| --- | --- | --- |
| `pui-shell` (`shell.component.*`) | Hardcoded single portal frame: `h-screen` flex column, centered `puiContainer`, top header, auto-breadcrumbs hidden on `max-sm`, full-page spinner, footer | Composable shell layouts (`pui-sidebar-shell`, `pui-topnav-shell`, `pui-split-shell`, `pui-workspace-shell`, etc.) backed by headless `ShellCore` |
| `PuiShellService` | Single purpose: `openRouteInSideMenu()` coordinating one slide-over multi-pane drawer with Angular `Router` | Headless `ShellCore` + `NavigationCore` state (open panes, active layout slots, responsive mode) |
| `pui-header` + `header-*-menu-item` + `header-logo` | Rigid 2-row portal header (`min-h-40`, service bar + `\|`-separated language links top-right, main nav bottom-right, `DomPortal` logo teleport into drawer, hardcoded `lg` breakpoint) | Composable `pui-top-bar` slots (`start`, `center`, `end`, `secondary`), generic `pui-nav-bar` / `pui-menubar`, and standalone `pui-locale-switcher` |
| `pui-footer` / `pui-sidenav-footer` + `footer-*` | Hardcoded portal footer (`flexBreakpoint: 'md' \| 'lg'`, reversed row order) plus duplicated drawer footer | Generic `pui-footer-bar` landmark + slot directives; drawer footer uses standard `pui-sheet` footer slot |
| `pui-side-navigation` + `pane` + `item` | Drill-down Miller-column overlay drawer (`w-screen lg:w-1/3 xl:w-1/4`) driven directly by Angular `Routes` (`PuiMetaRoute`) | Generic `pui-sidebar` (persistent, collapsible, rail, floating, inset) + `pui-nav-tree` renderer + optional drill-down drawer renderer |
| `pui-breadcrumb` + `pui-breadcrumb-item` | Couples items to `PuiShellService.openRouteInSideMenu()` (`shouldOpenSideNav`) and `PuiMetaRoutes` | Pure `pui-breadcrumb` consuming `NavItem[]` or projected items; router-to-breadcrumb adapter as an optional helper/directive |
| `pui-two-column-nav` + `pui-nav-expansion-panel` | Couples a fixed 2-column layout to DOM-scraping headings (`window:scroll`, `offsetTop` indicator) | Decoupled `pui-toc` (table of contents + `IntersectionObserver` scroll-spy directive) usable inside any docs or detail shell |
| `puiContainer`, `puiDetailPage`, `pui-two-column-layout` | Fixed single portal max-width and 2-column split proportions | Tokenized `pui-container` (`max-w` scale) + composable `pui-split-view` / `pui-resizable-group` |
| `PuiScreenBreakpoints`, `PUIBE_BREAKPOINT_MAX_W_LG` | Hardcoded custom viewport breakpoints (`375/600/900/1180/1480px`) duplicated in TS and CSS | Container-query (`@container`) and standard Tailwind responsive tokens; injectable breakpoint token |
| `PuiLocale`, `applyLanguageAriaAttributes`, `header/footer-language-menu-item` | Hardcoded 4-locale switch (`DE \| FR \| EN \| IT`) and imperative `Renderer2` `\|` separator | Generic `pui-locale-switcher` accepting any locale list + `Intl.DisplayNames` / consumer labels |
| `pui-status-hub` + `pui-status-toast` | Couples toast stack and blocking progress overlay directly to `@nexplore/practices-ng-status` | Standalone `pui-toaster` + `PuiToastService` (imperative + notification center); keep `@nexplore/practices-ng-status` bridge as an opt-in adapter |
| `pui-form-field`, `pui-checkbox-group`, `pui-radio-button-group` | Opinionated floating label, `"optional"` pill, left error bar (`border-l-control-invalid`), fixed `h-control` height | Tokenized `pui-field` with composable label/hint/error/optional slots and density tokens (`compact` / `comfortable`) |
| `pui-tabs` | Desktop pill buttons hard-switching to a native `<select>` on `< sm` | WAI-ARIA `pui-tabs` (`@angular/aria` / roving tabindex, horizontal scroll or overflow menu, optional vertical orientation) |
| `pui-expansion-panel` | Portal-specific visual variants (`highlight`, `white`, `brand`, `red`, `very-light-secondary`) | Generic `pui-accordion` / `pui-collapsible` styled via semantic surface tokens (`default`, `subtle`, `outline`) |
| `pui-teaser` | Portal card-link with fixed variants (`highlight`, `highlight-dark`, `red`, `brand`) and `role="link"` on `<div>` | Composable `pui-card` + semantic anchor/button overlay link |
| `pui-step-box` | Presentational single-step pill (`step`, `text`, `inactive`) with no step coordination | Headless `StepperCore` + composable `pui-stepper` (linear/non-linear, validation gates, horizontal/vertical) |
| `pui-inpage-search` | Portal-specific `bg-accent` padded search bar | Composable `pui-search-input` (clearable, debounced, loading indicator) usable in toolbars, headers, or pages |
| `pui-button` + `pui-button-arrows` | Portal-named variants (`accept`, `accept-primary`, `large-round`) and sliding hover arrows | Standard semantic variants (`primary`, `secondary`, `ghost`, `outline`, `destructive`) + `pui-icon-button`; sliding arrows move to optional portal pack |
| `PUIBE_MODAL_CONFIG`, `PUIBE_DIALOG_PRESETS`, `PUIBE_*` symbols | Legacy product prefix and opinionated confirmation copy presets | Neutral `PUI_*` tokens; generic `pui-dialog` / `pui-alert-dialog` primitives; presets as optional helper |
| `PRACTICES_TAILWIND_TRANSLATIONS`, `DateService` | `en`/`de`-only hardcoded `DD.MM.YYYY` defaults tied to `@ngx-translate/core` (`Practices.*`) | Pluggable `PUI_LABELS` / `provideLabels()` i18n contract (default English map, optional `@ngx-translate/core` adapter) |
| `pui-icon-enumeration`, `pui-arrow-link`, `pui-timeline` | Portal-specific visual idioms baked into core | Generalize `pui-badge` (covers enumeration), keep `pui-timeline` generic, move `pui-arrow-link` to optional portal pack |
| Icons (`icons-lucide`, `icons-ktbe`) & themes (`theme-ktbe.css`, `theme-nexplore.css`) | Already decoupled into optional secondary entry points / override themes | Keep as the reference pattern for optional product packs |

---

## 2. Composable Shell Concepts

Every shell shares a **headless `ShellCore`** (signal state for open/collapsed regions, active pane, responsive container tier, skip targets, focus restoration) plus **behavior directives** (`puiShellRegion`, `puiShellToggle`, `puiShellCollapse`, `puiPaneResize`, `puiShellBreakpoint`). Layouts are separate real components — no `<pui-shell mode="...">` god switch.

| Shell Concept | Component / Composition | Owned DOM & Behavior | Responsive Transition |
| --- | --- | --- | --- |
| **Sidebar** (collapsible / rail / floating / inset) | `<pui-sidebar-shell>` + `<pui-sidebar variant="fixed\|rail\|floating\|inset">` + `<pui-shell-main>` | CSS Grid track (`auto 1fr`), sticky sidebar, rail tooltip labels, `puiSidebarToggle` keyboard shortcut (`Ctrl/Cmd+B`) | Container `< md` -> `<pui-sidebar>` promotes automatically to a `<pui-sheet side="start">` drawer |
| **Top navigation** | `<pui-topnav-shell>` + `<pui-top-bar>` + `<pui-shell-main>` | Sticky header landmark, optional centered container, sub-bar slot (tabs/breadcrumbs) | Container `< md` -> nav items collapse into `<pui-sheet>` drawer or overflow menu |
| **Sidebar + Top bar** | `<pui-sidebar-shell>` with `<pui-top-bar>` slot (full-width or main-only) | Global top bar (brand, search/cmd+k, user menu) over collapsible sidebar + content | `< md` -> top bar stays, sidebar becomes drawer sheet |
| **Dual sidebar** | `<pui-sidebar-shell>` with two `<pui-sidebar side="start">` + `<pui-sidebar side="end">` | Primary navigation left, inspector/properties/activity panel right, independent collapse & persistence | `< lg` -> end inspector becomes end sheet; `< md` -> start nav becomes start sheet |
| **Mini rail with flyouts** | `<pui-sidebar-shell>` + `<pui-sidebar variant="rail">` + `<pui-nav-flyout>` | Narrow icon rail (`--spacing-rail`); hover/focus/click opens CDK-positioned flyout sub-menu | `< md` -> bottom tab bar or drawer sheet |
| **Mega menu** | `<pui-top-bar>` + `<pui-menubar>` + `<pui-mega-menu-panel>` | Full-width or container-width multi-column overlay panel with keyboard grid navigation and hover-intent delay | `< md` -> accordion tree inside drawer sheet |
| **Bottom tab bar (mobile)** | `<pui-mobile-shell>` + `<pui-top-bar>` + `<pui-shell-main>` + `<pui-bottom-nav>` | Fixed bottom navigation with `env(safe-area-inset-bottom)`, 3–5 primary destinations + "More" sheet | `>= md` -> pairs with `<pui-responsive-shell>` to switch to rail or sidebar |
| **Drawer / sheet nav** | `<pui-topnav-shell>` + `<pui-sheet side="start">` | Hidden navigation triggered by menu button; focus trap, Escape/backdrop/swipe-to-close | Same across breakpoints (ideal for focused/content-first apps) |
| **Split view / Master-detail** | `<pui-split-shell>` + `<pui-split-master>` + `<pui-split-detail>` | Persistent list pane beside detail pane; optional resizable divider and URL-synced selection | `< md` -> single-pane stack (list -> detail with back button transition) |
| **Multi-pane / Resizable panes** | `<pui-pane-group orientation="horizontal\|vertical">` + `<pui-pane>` + `<pui-pane-handle>` | Arbitrary nested splits, min/max/collapsible constraints, keyboard resize (`Arrow`/`Home`/`End`), persisted ratios | `< md` -> collapses secondary panes into tabs or bottom/side sheets |
| **Workspace with tabs (power user)** | `<pui-workspace-shell>` + `<pui-tab-strip>` + `<pui-pane-group>` | Closable/reorderable/pinned document tabs, dirty indicators, split-pane drop targets, quick switcher | `< md` -> single active tab + tab switcher sheet |
| **Full-screen / Kiosk** | `<pui-fullscreen-shell>` | Zero-chrome `100dvh` viewport (`safe-area` aware), optional floating HUD/exit control, Escape guard | Viewport-native across all sizes |
| **Docs layout with TOC** | `<pui-docs-shell>` + `<pui-sidebar>` + `<pui-shell-main>` + `<pui-toc>` | 3-column reading layout (nav tree, prose max-width, sticky "On this page" scroll-spy TOC) | `< xl` -> TOC moves to collapsible disclosure above article; `< md` -> sidebar moves to drawer |
| **Wizard / Stepper shell** | `<pui-wizard-shell>` + `<pui-stepper>` + `<pui-shell-main>` + `<pui-action-bar>` | Focused header (progress/exit), step indicator (sidebar or top), validated step outlet, sticky back/next footer | `< md` -> compact progress bar header + sticky bottom action bar |

**Responsive transition mechanism:**
- Shells observe their own host via `ResizeObserver` / CSS `@container` queries (not `window.innerWidth`), so shells also work inside embedded panes, previews, and Storybook viewports.
- A composable `puiShellResponsive` behavior directive maps container tiers (`compact` / `medium` / `expanded`, matching Material 3 / container-width tokens) to region presentation (`inline` -> `rail` -> `sheet` -> `bottom-nav`) without duplicating navigation trees.

---

## 3. Navigation Building Blocks

### Headless Navigation Model (`NavigationCore`)

A single signal-based tree model shared by every navigation renderer:

| Concept | Shape / Responsibility |
| --- | --- |
| `NavNode` | `{ id, label, icon?, href? \| routerLink?, queryParams?, badge?, disabled?, hidden?, children?, meta? }` |
| Grouping & sections | `NavGroup` (`id`, `label`, `collapsible?`, `items: NavNode[]`) for titled sections and dividers |
| Visibility & permissions | Pluggable `NavVisibilityHook` (`(node) => boolean \| Signal<boolean>`) evaluated reactively via `computed()` |
| Active matching | Configurable matcher (`exact`, `prefix`, custom predicate) + Angular `Router` adapter (`fromRoutes(routes)` optional, not mandatory) |
| Badges & live counts | Signal-backed `badge?: string \| number \| Signal<...>` with semantic tone (`neutral`, `info`, `warning`, `destructive`) |
| State persistence | Optional expansion/pinning persistence hook (e.g. `localStorage` or user preference store) |

### Renderers (all consume `NavigationCore` or projected items)

| Renderer | Component | Keyboard & WAI-ARIA Contract |
| --- | --- | --- |
| **Sidebar tree** | `<pui-nav-tree>` | `role="tree"` / `treeitem` (or nested `nav > ul` with `aria-expanded` & `aria-current="page"`), `ArrowUp/Down/Left/Right`, `Home/End`, typeahead |
| **Tabs** | `<pui-tabs>` / `<pui-tab-list>` / `<pui-tab>` / `<pui-tab-panel>` | WAI-ARIA Tabs (`role="tablist/tab/tabpanel"`, `aria-selected`, `aria-controls`), roving tabindex, automatic or manual activation, overflow menu |
| **Breadcrumbs** | `<pui-breadcrumb>` / `<pui-breadcrumb-item>` | `<nav aria-label="Breadcrumb"><ol>`, `aria-current="page"` on tail, automatic middle truncation into dropdown menu when constrained |
| **Menubar / Top nav** | `<pui-menubar>` / `<pui-menu-item>` / `<pui-menu>` | WAI-ARIA Menubar (`role="menubar/menu/menuitem"`), `ArrowLeft/Right` across top items, `ArrowDown/Up` inside popups, `Escape` closes & restores focus |
| **Command palette** | `<pui-command-palette>` | WAI-ARIA Combobox + Listbox (`aria-activedescendant`, grouped results, fuzzy filter, recent items, keyboard shortcuts hints) |
| **Bottom nav** | `<pui-bottom-nav>` / `<pui-bottom-nav-item>` | `<nav aria-label>`, `aria-current="page"`, 48px+ touch targets, badge dot/count, hides or adapts on scroll/keyboard open |
| **Table of contents** | `<pui-toc>` + `[puiScrollSpy]` | `<nav aria-label="On this page">`, `IntersectionObserver`-driven `aria-current="location"`, nested heading indentation |

---

## 4. Mobile Blocks

| Block | Primitive / Directive | Core Behavior & A11y |
| --- | --- | --- |
| **Sheet / Drawer** | `<pui-sheet side="start\|end\|top\|bottom">` | CDK Overlay + `role="dialog"` + `aria-modal`, focus trap, backdrop dismiss, swipe-to-dismiss gesture, `prefers-reduced-motion` |
| **Bottom sheet** | `<pui-bottom-sheet>` (or `<pui-sheet side="bottom" [snapPoints]>`) | Drag handle, configurable snap points (`['40%', '90%']`), modal or non-modal (interactive background), keyboard snap cycling (`ArrowUp/Down` on handle) |
| **Pull-to-refresh** | `[puiPullToRefresh]` | Touch/pointer pull threshold at scroll top, visual indicator using `<pui-icon name="spinner">`, live-region announcement (`aria-live="polite"`), respects `overscroll-behavior` |
| **Swipe actions** | `[puiSwipeActions]` + `<pui-swipe-action>` | Horizontal reveal of leading/trailing row actions (archive, delete), full-swipe threshold, accessible fallback menu button so keyboard/SR users have 100% parity |
| **Sticky action bar** | `<pui-action-bar position="bottom\|top">` | Sticky/fixed footer bar for forms, wizards, and bulk selection actions; safe-area padding + elevation token |
| **Safe-area handling** | CSS utilities (`p-safe`, `pb-safe`, `pt-safe`, `inset-safe`) in `utilities.css` | Maps `env(safe-area-inset-*)` cleanly to spacing tokens for notched/home-indicator devices |
| **Touch targets** | Token `--size-touch-min` (`2.75rem` / 44px) + `pui-touch-target` utility | Guarantees >= 44x44px hit area on compact icon buttons/checkboxes via pseudo-element expansion without bloating visual layout |
| **Virtualized lists** | `<pui-virtual-list>` (on `@angular/cdk/scrolling`) | Fixed and auto-size virtual scrolling, sticky section headers, keyboard navigation, infinite-load hook compatible with `TableViewSource` |

---

## 5. Power-User Desktop Blocks

| Block | Primitive / Directive | Core Behavior & A11y |
| --- | --- | --- |
| **Command palette (`Cmd/Ctrl+K`)** | `<pui-command-palette>` + `PuiCommandRegistry` | Global searchable command/navigation launcher, grouped providers (routes, actions, async search), nested pages, shortcut badges |
| **Keyboard shortcuts registry + help overlay** | `PuiShortcutService` + `[puiShortcut]` + `<pui-shortcut-help-dialog>` | Scoped chords & sequences (`g d`, `mod+k`), input-field suppression, conflict detection, auto-generated `?` cheat-sheet overlay |
| **Resizable / dockable panels** | `<pui-pane-group>` / `<pui-pane>` / `<pui-pane-handle>` | Pointer + keyboard resizing (`role="separator"`, `aria-valuenow/min/max`), double-click reset, collapse/snap, optional drag-to-dock layout serialization |
| **Context menus** | `[puiContextMenu]` (on `@angular/cdk/menu`) | Right-click & `Shift+F10` / `ContextMenu` key trigger at pointer/element coordinates, submenus, checkboxes, radios, shortcut labels |
| **Multi-select with range / Shift** | `SelectionCore` extension (`puiRangeSelect`) | `Shift+Click` / `Shift+Arrow` range selection, `Ctrl/Cmd+Click` toggle, `Ctrl/Cmd+A` select-all; shared by tables, lists, and grids |
| **Inline editing** | `<pui-inline-edit>` + `[puiEditableCell]` | Click/Enter/F2 to activate Signal Forms control in place, Enter/blur commits, Escape reverts, async save busy/error states |
| **Toasts & notification center** | `PuiToastService` + `<pui-toaster>` + `<pui-notification-center>` | Stackable auto-dismiss toasts (pause on hover/focus, undo action, `aria-live`) + persistent inbox drawer with read/unread, grouping, clear-all |
| **Density setting** | `data-density="compact\|comfortable\|spacious"` token layer | Pure CSS variable scaling (`--spacing-control`, `--spacing-cell`, `--text-control`) scoped to `:root` or any subtree — zero component branching |
| **Split buttons** | `<pui-split-button>` | Primary action button paired with adjacent dropdown trigger sharing height/border tokens, separate accessible labels |
| **Toolbar overflow** | `<pui-toolbar>` + `[puiToolbarOverflow]` | `ResizeObserver` measures items and moves overflowing actions into a trailing `"more"` dropdown menu automatically, preserving keyboard navigation |

---

## 6. Parity Reference

| Domain | Building Block | Common Reference (shadcn / Radix / Material) | Status |
| --- | --- | --- | --- |
| **Shells** | Sidebar shell (collapsible / rail / floating / inset) | shadcn `Sidebar`, Material `Sidenav` | `new` |
| **Shells** | Top-nav shell & top bar | Material `Toolbar`, shadcn header patterns | `adapt` (`pui-shell` / `pui-header`) |
| **Shells** | Dual sidebar & mini-rail flyouts | IDE / admin shells (VS Code, Linear) | `new` |
| **Shells** | Split view / master-detail | macOS/iPadOS split view, Material list-detail | `adapt` (`pui-two-column-layout`) |
| **Shells** | Resizable multi-pane group | shadcn `Resizable` (`react-resizable-panels`) | `new` |
| **Shells** | Workspace with tabs / Docs with TOC / Wizard / Full-screen | IDE tabs, Fumadocs/Starlight, Material `Stepper` | `new` (`adapt` `pui-two-column-nav`, `pui-step-box`) |
| **Navigation** | Headless `NavigationCore` + Sidebar tree | shadcn `SidebarMenu`, Radix `NavigationMenu` | `adapt` (`pui-side-navigation`) |
| **Navigation** | Breadcrumbs (with overflow truncation) | shadcn `Breadcrumb` | `adapt` (`pui-breadcrumb`) |
| **Navigation** | Tabs (ARIA tablist + overflow) | Radix `Tabs`, Material `MatTabs` | `adapt` (`pui-tabs`) |
| **Navigation** | Menubar & mega menu | Radix `Menubar` / `NavigationMenu` | `new` |
| **Navigation** | Bottom tab bar | Material `NavigationBar` | `new` |
| **Navigation** | Scroll-spy TOC | Docs TOC | `adapt` (`pui-nav-expansion-panel`) |
| **Mobile** | Sheet / Drawer & Bottom sheet (snap points) | shadcn `Sheet` / `Drawer` (Vaul), Material `BottomSheet` | `adapt` (`pui-side-overlay-panel`) |
| **Mobile** | Pull-to-refresh & Swipe actions | Ionic / iOS / Android list patterns | `new` |
| **Mobile** | Sticky action bar, safe-area utilities, touch targets | Mobile web standards | `new` |
| **Mobile** | Virtualized list | `@angular/cdk/scrolling` | `new` |
| **Desktop** | Command palette (`Cmd/Ctrl+K`) | shadcn `Command` (`cmdk`) | `new` |
| **Desktop** | Keyboard shortcuts registry + help overlay | Linear / GitHub shortcut system | `new` |
| **Desktop** | Context menu & Dropdown menu | Radix `ContextMenu` / `DropdownMenu` | `adapt` (`pui-dropdown-button`) |
| **Desktop** | Multi-select with Shift/range | TanStack Table / Finder selection | `adapt` (`puiSelection` / `SELECTION`) |
| **Desktop** | Inline editing | AG Grid / Notion / Linear inline edit | `new` |
| **Desktop** | Toaster & Notification center | shadcn `Sonner`, Novu / GitHub inbox | `adapt` (`pui-toast` / `pui-status-hub`) |
| **Desktop** | Density tokens (`compact` / `comfortable`) | Material density, AG Grid density | `new` |
| **Desktop** | Split button & Toolbar overflow | Material `Toolbar`, Fluent `Overflow` | `new` |
| **Core UI** | Data table & Grid table (3-layer composable) | TanStack Table + shadcn `DataTable` | `have` |
| **Core UI** | Signal Forms controls (input, select, combobox, checkbox, radio, date/calendar, file) | shadcn Form / Radix Select / Popover Calendar | `have` (`adapt` `pui-form-field` styling assumptions) |
| **Core UI** | Dialog / Modal / Action dialog / Flyout / Tooltip | Radix `Dialog` / `AlertDialog` / `Popover` / `Tooltip` | `have` (`adapt` `PUIBE_*` naming) |
| **Core UI** | Accordion / Expansion panel / Card / Badge / Separator | shadcn `Accordion`, `Card`, `Badge`, `Separator` | `adapt` (`expansion-panel`, `teaser`, `icon-enumeration`) |
| **Core UI** | Pluggable DI icons + optional packs | Custom / Lucide / Material Symbols | `have` |
| **Core UI** | 3-layer CSS tokens + `@layer components` styleability | shadcn / Tailwind 4 tokens | `have` |

---

## 7. Phasing Proposal

Each phase is independently shippable and keeps all lint, Stylelint, unit, schematic, and Storybook gates green.

| Phase | Scope | Moves Out of Core into Optional Packs |
| --- | --- | --- |
| **Phase 1 — Foundation Decoupling & Density** | Introduce `PUI_LABELS` / `provideLabels()` i18n contract (with optional `@ngx-translate/core` adapter), density token layer (`compact`/`comfortable`), safe-area + touch-target CSS utilities, container-query breakpoint tokens, rename `PUIBE_*` tokens to `PUI_*`, add generic `pui-badge` / `pui-card` / `pui-separator`, refactor `pui-tabs` and `pui-breadcrumb` to be shell-agnostic. | Extract portal-specific components (`pui-header`, `pui-footer`, `pui-sidenav-footer`, `pui-side-navigation`, `pui-teaser`, `pui-arrow-link`, `pui-button-arrows`, `pui-inpage-search`) into an optional secondary entry point (`@nexplore/practices-ui-tailwind/portal-pack` or similar) alongside `icons-ktbe`. |
| **Phase 2 — Headless `NavigationCore` & Primary Shells** | Ship `NavigationCore` + `ShellCore` + responsive container-tier behavior; ship `<pui-sidebar-shell>` (fixed, collapsible, rail, floating, inset, dual), `<pui-topnav-shell>`, `<pui-sheet>` (4 sides), `<pui-nav-tree>`, `<pui-menubar>`, `<pui-toc>`, `<pui-docs-shell>`, and `<pui-wizard-shell>` + headless `StepperCore`. | Keep `@nexplore/practices-ng-status` integration as an opt-in adapter on top of the new standalone `PuiToastService` + `<pui-toaster>`. |
| **Phase 3 — Mobile & Responsive Layouts** | Ship `<pui-mobile-shell>` + `<pui-bottom-nav>`, bottom sheet snap points, `<pui-split-shell>` (master-detail with compact stack transition), `<pui-action-bar>`, `[puiPullToRefresh]`, `[puiSwipeActions]`, and `<pui-virtual-list>`. | — |
| **Phase 4 — Power-User Desktop Blocks** | Ship `<pui-pane-group>` / `<pui-pane>` / `<pui-pane-handle>`, `<pui-workspace-shell>` (document tabs), `PuiShortcutService` + `<pui-shortcut-help-dialog>`, `<pui-command-palette>` (`Cmd/Ctrl+K`), `[puiContextMenu]`, `<pui-split-button>`, `<pui-toolbar>` overflow, `puiRangeSelect` (Shift+click/arrow), `<pui-inline-edit>`, and `<pui-notification-center>`. | — |

---

## 8. Open Questions for the Owner

1. **Optional portal pack location:** Should existing portal-shaped components (`pui-header`, `pui-footer`, `pui-side-navigation`, `pui-teaser`, `pui-arrow-link`, `pui-button-arrows`) move to a secondary entry point inside this package (`@nexplore/practices-ui-tailwind/portal`), or to a separate package?
   - **Recommended:** Secondary entry point (`@nexplore/practices-ui-tailwind/portal`) matching `icons-ktbe` / `icons-lucide` — keeps schematics, versioning, and token coupling simple while keeping core lean and tree-shakable.
2. **i18n dependency in core:** Should core components drop their hard dependency on `@ngx-translate/core` in favor of a lightweight signal `PUI_LABELS` DI token, with `@ngx-translate/core` shipped as an optional bridge?
   - **Recommended:** Yes — apps without `@ngx-translate/core` (e.g. Angular `@angular/localize` or custom i18n) can adopt the library with zero extra peer dependencies, while existing apps wire `provideTranslateLabels()` in one line.
3. **`@nexplore/practices-ng-status` coupling:** Should `PuiToastService` / `<pui-toaster>` work standalone with `pui-status-hub` as an optional adapter on top?
   - **Recommended:** Yes — decouples basic toasts/notifications from the status hub while keeping full `StatusHubService` integration for apps that use it.
4. **Form-field aesthetic defaults:** Should `pui-form-field` keep the floating-label + `"optional"` pill as the default, or switch to a neutral stacked-label default with floating-label as a composable variant/theme?
   - **Recommended:** Neutral stacked-label default in core with floating-label and `"optional"` badge available via composable slot/attribute (`labelPlacement="floating"`), configurable globally in `providePracticesTailwind({ forms })`.
5. **Responsive breakpoint model:** Should shells switch layouts via container queries (`ResizeObserver` on shell host) or viewport media queries?
   - **Recommended:** Container queries (`ResizeObserver` + CSS `@container`) by default so shells work identically in full-page apps, embedded micro-frontends, split previews, and Storybook.
6. **Router coupling in `NavigationCore`:** Should `NavigationCore` accept plain `NavNode[]` data first and offer `fromRouterConfig(routes)` as an optional adapter, or stay `Routes`-first?
   - **Recommended:** Plain `NavNode[]` first + optional `fromRouterConfig()` adapter — supports dynamic/backend-driven menus, external links, and action items cleanly without distorting Angular route metadata.
7. **Workspace tabs & dockable panes scope:** For Phase 4's `<pui-workspace-shell>`, is resizable splits + reorderable/closable tabs enough for v1, or do we need full drag-to-dock / floating tear-off windows?
   - **Recommended:** Resizable nested splits + reorderable/closable/pinned tabs for v1; keep the headless layout tree serializable so drag-to-dock can layer on later without changing the core.
8. **Schematics delivery for shells & blocks:** Should `ng add` offer an optional `--shell` starter flag (e.g. `sidebar`, `topnav`, `none`) that scaffolds a chosen shell in addition to `add-component`?
   - **Recommended:** Keep `ng add` focused on setup (Tailwind, theme, icons, providers) and add a dedicated `add-shell` (or `add-component` group) schematic so apps can scaffold or swap shells independently.
