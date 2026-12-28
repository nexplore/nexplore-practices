# Practices.Ui.Tailwind

Component library built with Angular and Tailwind CSS.

Run `ng add @nexplore/practices-ui-tailwind` for the shared theme and providers. Import the shared shell and services from the package. Copy individual controls into your app to customize them. See [Installation](#installation).

See [Schematics Readme](./schematics/README.md) for more details on tooling.

[Feedback](./src/lib/feedback/README.md) is opt-in. Compose the picker, review sheet and submission destinations or use the default flow.

## Component readiness

The example app lists the readiness of each component and directive based on the reliability of its supported behavior.

- **Experimental** (default): the design, API or behavior may still change.
- **Preview**: usable in applications, with feedback and edge cases still under review.
- **Stable**: the API, interactions, accessibility, responsive layouts and themes have been reviewed. A close KTBE equivalent can retain its established behavior, as Step box does.
- **Deprecated**: still available. Specify a `replacement` guide entry so the example can link to the recommended alternative.

Search for a readiness name to filter the guide. The directory marks exceptions to the experimental default. Examples and workpanes show the rating. A group shows the strongest warning: deprecated, experimental, preview, then stable. Tutorials without a component have no rating.

## Overview

This library provides a comprehensive set of Angular components, directives, and services. It uses Tailwind CSS for styling and Angular CDK for enhanced functionality.

## Composition first

Every component must let the application own its markup. Start with native elements, standalone directives and projected children. Use inputs for state and options, not for a description of the UI. Data adapters can be convenient, but never make an array of configuration objects the only way to supply content or actions.

Keep behavior local: a group owns disclosure, a link owns navigation, and a sibling button owns its action. Allow `@if`, `@for`, custom components and ordinary HTML between the parts. Preserve native focus and keyboard behavior. For each new or changed component, show a mixed-content example and test that the parts work independently.

Use `pui-icon` for every icon, including disclosure arrows and checkmarks. Resolve names through the icon registry so the active pack controls their appearance. Do not draw icons with borders, pseudo-elements or text characters.

For example, `PuiNavListDirective` and `PuiNavGroupComponent` work inside a sidebar, a sheet or a plain page. Bind `[(open)]` to control a group or leave it unbound for local state. Arrow keys move through visible entries and into or out of groups; Tab still reaches custom actions.

```html
<nav puiNavList aria-label="Field guide">
    <pui-nav-group [open]="true">
        <span puiNavHeading>Collections</span>
        <pui-nav-group [open]="true">
            <span puiNavHeading>Data</span>
            <div puiNavRow>
                <a puiNavItem routerLink="/tables">Grid table</a>
                <button type="button" (click)="saveGrid()">Save</button>
            </div>
        </pui-nav-group>
    </pui-nav-group>
</nav>
```

## Bulk review

Use `pui-diff` anywhere, or project previews into `pui-change-item` inside a `pui-change-set`. No form registration is needed. `reviewPreview` accepts permitted display pairs, a count or a note. `reviewFields` compares only explicitly listed keys present on both records. Missing fields never imply removals. Send only data the reviewer may see.

```html
<pui-change-set heading="Guide shortcuts">
    @for (item of batch.items(); track item.id) {
    <pui-change-item
        [name]="item.id"
        [kind]="item.kind"
        [changes]="preview(item)"
        [included]="batch.includes(item.id)"
        (includedChange)="batch.include(item.id, !!$event)"
    >
        @if (item.kind !== 'remove') {
        <button type="button" slot="action" (click)="edit(item.id)">Edit</button>
        }
    </pui-change-item>
    }
    <button slot="actions" type="button" (click)="apply(batch.selected())">Apply selected</button>
</pui-change-set>
```

`new PuiDraftBatch(items)` selects additions and updates by default. Use selection only for independent operations. Treat the supplied records as immutable. `batch.edit(id)` returns a working copy in `session.model` for a Signal Form or an existing editor. Pass a copy function for models that cannot use `structuredClone`. Validate, then call `session.update()` to replace the proposal or `session.cancel()` to discard it. Neither saves to a server. The application owns authorization, revision checks, persistence and error handling.

See the [review story](./src/lib/change-review/change-review.stories.ts) for independent diff previews. The shortcut editor in the guide shows how to edit and apply a batch.

## Workpanes

Use `pui-workspace-shell` when people need to keep several documents open and compare them side by side. For a single view with a few sections, use tabs instead. Bind `[(layout)]` to a `WorkspaceLayout` tree of tab groups and splits. Render the active document of each group with a projected `<ng-template let-tab>`. Keep edits in the application keyed by stable document IDs, not in a panel that can be replaced.

Pin or close a tab directly, or open its menu to split or join groups. Drop a tab on a group edge to split it again. Narrow containers show a document switcher instead. See the [workspace story](./src/lib/workspace-shell/desktop.stories.ts) and the guide’s Workpanes layout.

## Adaptive layouts

Keep search and filters visible beside `pui-toolbar`. Put related actions such as Grid and Table inside one `pui-toolbar-group` so they move into More together when space runs out. Bind `[checked]` on each action to keep its state visible in both places.

Use `gap-x-action-gap` for independent actions. It follows `--space-action-gap` (12px in Classic, 16px in Nexplore, 20px in KTBE at the default root size). Use `gap-y-stack-gap` for wrapped rows. Joined controls and icon-to-label spacing stay separate.

Set `--layout-alignment` on the theme root or a surrounding region. In a wide wizard, `center` (Classic and Nexplore) centers each step in an equal column. `stretch` (KTBE) moves the first and last steps closer to the edges and distributes the others evenly. The markers, labels and compact summary stay the same. Tabs, segmented controls and toggle groups size to their content independently of this setting.

Use one panel for one task. `side="auto"` opens at the bottom below 37.5rem, at the logical end from 56.25rem, and in between uses the opening interaction: bottom for touch, end for a mouse or keyboard. The panel keeps its input mode until dismissed. Resizing changes placement without replacing the content. Snap points apply only at the bottom.

```html
<button (click)="editor.open.set(true)">Edit</button>
<pui-sheet #editor side="auto" titleKey="Edit" [snapPoints]="['65%', '92%']">
    <h2 slot="title">Edit</h2>
    <app-editor />
    <button slot="actions" type="button" (click)="editor.open.set(false)">Cancel</button>
</pui-sheet>
```

Use `slot="title"` and `slot="actions"` on direct children to keep the title, close button and footer visible while the body scrolls. Footer buttons share the width on bottom sheets and align to the end in drawers. Override `--sheet-actions-align` and `--sheet-actions-gap` or project a custom action bar.

For a command palette, bind `[side]="{ compact: 'bottom', touch: 'bottom', wide: 'top' }"`. For a fixed edge, use `side="start"`, `end`, `top` or `bottom`. Inject `PuiAdaptiveLayout` to reuse `choose()` in other components. Keep keyboard actions available in every layout, including on touch devices. Use `--sheet-drawer-width`, `--sheet-padding`, `--sheet-touch-target` and `slot="close-icon"` for presentation.

## Key Features

- **Fully styled UI components** easily themable
- **Standalone components** for easy integration with Angular applications
- **Responsive design** supporting various screen sizes
- **Accessibility support** for inclusive user experiences
- **Tailwind CSS integration** for consistent styling
- **Type-safe interfaces** for improved developer experience

## Core Components

### Layout Components

- [Shell components](./portal/src/lib/shell/shell.component.ts) - Application layout structure
- [Two-column container](./src/lib/common/two-column-container.component.ts) - Flexible layout patterns ([Storybook](./src/lib/common/two-column-container.stories.ts))
- [Header](./portal/src/lib/header/header.component.ts) - Header component ([Storybook](./portal/src/lib/header/header.stories.ts))
- [Footer](./portal/src/lib/footer/footer.component.ts) - Footer component
- [Skip Link](./src/lib/skip-link/skip-link.component.ts) - Accessibility feature to skip to main content

### Navigation Components

- [Breadcrumb](./src/lib/breadcrumb/breadcrumb.component.ts) - Path-based navigation ([Storybook](./src/lib/breadcrumb/breadcrumb.stories.ts))
- [Side Navigation](./portal/src/lib/side-navigation/side-navigation.component.ts) - Collapsible side menu ([Storybook](./portal/src/lib/side-navigation/side-navigation.stories.ts))
- [Tabs](./src/lib/tabs/tabs.component.ts) - Tabbed interface ([Storybook](./src/lib/tabs/tabs.stories.ts))
- [Step Box](./src/lib/step-box/step-box.component.ts) - Step-by-step progression indicator ([Storybook](./src/lib/step-box/step-box.stories.ts))
- [Arrow Link](./portal/src/lib/link/arrow-link.component.ts) - Links with arrow indicators

### Display Components

- [Timeline](./src/lib/timeline/timeline.component.ts) – Vertical timeline layout with optional left/right alignment, used to visually represent events in chronological order

### Form controls

- [Signal Forms](#form-components) with [form fields](./src/lib/form-field/form-field.component.ts), [text inputs](./src/lib/input/input.directive.ts) and [select controls](#selects)

### Portal and navigation

- [Teaser](./portal/src/lib/teaser/teaser.component.ts) - Content preview ([Storybook](./portal/src/lib/teaser/teaser.stories.ts))
- [Two-column navigation](./src/lib/two-column-nav/two-column-nav.component.ts) - Split-view navigation layout ([Storybook](./src/lib/two-column-nav/two-column-nav.stories.ts))

### Feedback & Status

- [Status Hub](./status/src/lib/status-hub/status-hub.component.ts) - Central status management for providing user feedback ([Storybook](./status/src/lib/status-hub/status-hub.stories.ts))
- [Toast](./src/lib/toast/toast.component.ts) - Notification messages ([Storybook](./src/lib/toast/toast.stories.ts))
- [Modal](./src/lib/popup/modal.component.ts) and [Flyout](./src/lib/popup/flyout.component.ts) - Dialog interfaces ([Storybook](./src/lib/popup/popups.stories.ts))
- [Action Dialog](./src/lib/popup/action-dialog.service.ts) - Pre-configured confirmation dialogs ([Storybook](./src/lib/popup/action-dialog.stories.ts))
- [In-page Search](./portal/src/lib/inpage-search/inpage-search.component.ts) - Search within the current page ([Storybook](./portal/src/lib/inpage-search/inpage-search.stories.ts))
- [Side Overlay Panel](./src/lib/side-overlay-panel/side-overlay-panel.service.ts) – Service-based slide-in panel for contextual content or workflows, supporting dynamic content injection, title translation, and full lifecycle management via Angular CDK overlay

### Buttons & Interactions

- [Button](./src/lib/button/button.directive.ts) - Standard and variant buttons ([Storybook](./src/lib/button/button.stories.ts))
- [Button Arrows](./portal/src/lib/button-arrows/button-arrows.component.ts) - Buttons with directional arrows
- [Button Spinner](./src/lib/button/button-spinner.component.ts) - Loading indicator for buttons
- [Dropdown Button](./src/lib/dropdown-button/dropdown-button.component.ts) - Button with dropdown menu
- [Selection](./src/lib/selection/index.ts) - Components for item selection

### Icons

The library includes a basic set of svg-based icons:

- Navigation icons (arrows, hamburger menu, home)
- Action icons (edit, download, upload)
- Status icons (valid, invalid, spinner)
- Enumeration icon (displays numbers as icons)
- And many more

### Utility Directives

- [Hide If Empty Text](./src/lib/util/hide-if-empty-text.directive.ts) - Hides elements with empty text ([Storybook](./src/lib/util/hide-if-empty-text.stories.ts))
- [Observe Screen Position](./src/lib/util/observe-screen-position.directive.ts) - Track element position
- [Observe Scroll Position](./src/lib/util/observe-scroll-position.directive.ts) - Track scroll events
- [Observe Size](./src/lib/util/observe-size.directive.ts) - Track element size changes
- [Sticky](./src/lib/util/sticky.directive.ts) - Create sticky positioned elements
- [Add Title If Ellipsis](./src/lib/util/add-title-if-ellipsis.directive.ts) - Auto-add title attributes

## Requirements

Use Angular 22 with Angular CDK and Angular Aria 22.3 or later in the 22.x line, and Tailwind CSS 4. Use a browser that supports `appearance: base-select` for the customized native select. Apps using Sass or Less need a separate CSS entry for Tailwind.

## Installation

Run the Angular CLI in the application workspace. The first command sets up the shared foundation. The second copies a button and its dependencies into your application.

```bash
ng add @nexplore/practices-ui-tailwind
ng g @nexplore/practices-ui-tailwind:add-component --names button
```

`ng add` sets up the following pieces.

- **Styles.** It copies the default theme, base styles, utilities and animations into `src/practices-ui-tailwind/`. Choose a different location with `--dest` or a theme with `--theme theme-ktbe.css`. Variants import the default tokens.
- **Tailwind.** It installs the PostCSS plugin and adds the imports to the global CSS entry. The package's `sources.css` scans compiled Angular templates. A separate `@source` scans the copied files. For a Sass or Less app the schematic registers a CSS entry ahead of the existing stylesheet.
- **Providers.** It registers `providePracticesTailwind()` and the Lucide icon pack. Choose `--icon-pack ktbe` or `--icon-pack none` to change icons. Use `--skip-provider` to configure providers yourself. The app retains its title strategy and translation setup.
- **Shell.** Add `--shell sidebar` or `--shell topnav` to generate an `AppShell` with its own router outlet. [Render it in your root component](#application-shell-setup).

Rerunning the command reuses the destination and keeps existing setup. In a multi-project workspace, pass `--project <name>` to every schematic. Each app tracks its own copied files in `.practices-ui/<project>.hashdb.json`.

### Adding components

```bash
ng g @nexplore/practices-ui-tailwind:add-component --names button,breadcrumb
ng g @nexplore/practices-ui-tailwind:add-component --names form,form-field,input
ng g @nexplore/practices-ui-tailwind:add-component --all
```

Choose individual names for the components you use. `--all` copies the entire catalog and imports all its global styles. The schematic follows imports, re-exports and external templates, adds missing dependencies and keeps existing files. Each copied global stylesheet appears once. Component-scoped styles stay with their Angular components.

Import copied controls from their local paths. The examples assume a component under `src/app/` and the default destination. Shared configuration, the label pipe, shell components and workflow services come from the package. The [schematics guide](./schematics/README.md) covers the full set of commands.

The default configuration uses browser confirmation for unsaved changes. For a styled dialog, add `--names providers` with `add-component` and import `providePracticesTailwind` from `../practices-ui-tailwind/lib/providers/practices-tailwind.providers`. The schematic includes its popup dependencies.

### Manual setup

```bash
npm install @nexplore/practices-ui-tailwind
npm install --save-dev tailwindcss @tailwindcss/postcss postcss
```

Register the plugin in `.postcssrc.json`.

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

For the full set of styles, put this single import in `src/styles.css`. It includes Tailwind, the default theme, all core component styles and the source scan for the installed package.

```css
@import '@nexplore/practices-ui-tailwind/styles.css';
```

For a smaller build with copied files, the equivalent setup for a button uses the following imports. Keep the `@source` path relative to the stylesheet. The schematic manages these lines when you add or update components.

```css
@import 'tailwindcss';
@import '@nexplore/practices-ui-tailwind/sources.css';
@import './practices-ui-tailwind/theme.css';
@import './practices-ui-tailwind/base.css';
@import './practices-ui-tailwind/utilities.css';
@import './practices-ui-tailwind/lib/button/button.css';
@import './practices-ui-tailwind/lib/icons/icons.css';
@import './practices-ui-tailwind/animations.css';
@source './practices-ui-tailwind';
```

See [THEMING.md](THEMING.md) for theme tokens, dark mode and custom themes. In the guide, Appearance controls the theme, layout and color mode independently. Coarse pointers get larger targets automatically.

### Keeping copied components up to date

```bash
ng g @nexplore/practices-ui-tailwind:update-components
ng g @nexplore/practices-ui-tailwind:update-components --names button,breadcrumb --dry-run
```

The default `--apply auto` updates unchanged files. For files with local edits, it prints a diff and leaves the edits intact. Use `--apply all` only when you intend to replace those edits with the packaged version.

## Usage

### Basic Setup

Use the providers in `src/app/app.config.ts` with the routes exported by your app.

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(routes),
        providePracticesTailwind({ forms: { hideInvalidIfUntouched: true } }),
        provideLucideIcons(),
    ],
};
```

The standalone `puiLabel` pipe uses the built-in English labels by default.

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiLabelPipe } from '@nexplore/practices-ui-tailwind';
import { PuiButtonDirective } from '../practices-ui-tailwind/lib/button/button.directive';

@Component({
    selector: 'app-save',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective, PuiLabelPipe],
    template: `<button type="button" puiButton>{{ 'Practices.Labels_Save' | puiLabel }}</button>`,
})
export class SaveButton {}
```

For applications using `@ngx-translate/core` 17 or 18, add the following providers after `providePracticesTailwind()`. If the app already configures a translation loader, keep it, merge `PRACTICES_TAILWIND_TRANSLATIONS[lang]` from `/translate` with the app's own messages and add only `provideTranslateLabels()`.

```typescript
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { PracticesTailwindTranslateLoader, provideTranslateLabels } from '@nexplore/practices-ui-tailwind/translate';

export const translations = [
    provideTranslateService({
        lang: 'en',
        fallbackLang: 'en',
        loader: provideTranslateLoader(PracticesTailwindTranslateLoader),
    }),
    provideTranslateLabels(),
];
```

### Application Shell Setup

Run `ng g @nexplore/practices-ui-tailwind:add-shell --shell sidebar` if you skipped the shell during installation. In `src/app/app.ts`, render the generated shell in place of the root outlet. It builds navigation from the router configuration.

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppShell } from './app-shell';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AppShell],
    template: `<app-shell />`,
})
export class App {}
```

For the portal layout, import its header, footer, side navigation and in-page search from `@nexplore/practices-ui-tailwind/portal` and add `@import '@nexplore/practices-ui-tailwind/portal.css';` to the global CSS imports.

#### Navigation Protection with Global Dirty Guard

Import `PuiGlobalDirtyGuardDirective` from `@nexplore/practices-ng-dirty-guard` into the component that owns the outlet. On each participating Signal Form, enable `enableDirtyFormNavigationGuard` with `puiForm`. When navigation would discard edits, the user can stay on the page or continue.

```html
<router-outlet puiGlobalDirtyGuard />
```

### Form Components

The form controls are native [Signal Forms](https://angular.dev/guide/forms/signals/overview) controls
(`FormValueControl` / `FormCheckboxControl` of `@angular/forms/signals`). Bind them with the `[formField]` directive;
the `pui-form-field` around a control reads the state of that field (required marker, validation messages, disabled,
pending). Copy `button,form,form-field,input` and register `provideHttpClient()` at the root to use this example.

```typescript
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, submit } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import { firstValueFrom } from 'rxjs';
import { PuiButtonDirective } from '../practices-ui-tailwind/lib/button/button.directive';
import { PuiFormDirective } from '../practices-ui-tailwind/lib/form/form.directive';
import { PuiFormFieldComponent } from '../practices-ui-tailwind/lib/form-field/form-field.component';
import { PuiLabelDirective } from '../practices-ui-tailwind/lib/form-field/label.directive';
import { PuiNoticeDirective } from '../practices-ui-tailwind/lib/form-field/notice.directive';
import { PuiInputDirective } from '../practices-ui-tailwind/lib/input/input.directive';

@Component({
    selector: 'app-example-form',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormRoot,
        FormField,
        PuiFormDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiNoticeDirective,
        PuiButtonDirective,
    ],
    template: `
        <form [formRoot]="exampleForm" puiForm [enableDirtyFormNavigationGuard]="true">
            <pui-form-field class="w-1/2">
                <label puiLabel>Text Input</label>
                <input puiInput type="text" [formField]="exampleForm.textInput" />
                <p puiNotice>Additional information about this field</p>
            </pui-form-field>

            <pui-form-field class="w-1/2">
                <label puiLabel>Required Input</label>
                <input puiInput type="text" [formField]="exampleForm.requiredInput" />
            </pui-form-field>

            <button puiButton type="button" variant="primary" [clickCommand]="saveCommand">Submit</button>
        </form>
    `,
})
export class ExampleFormComponent {
    private readonly _httpClient = inject(HttpClient);

    protected readonly exampleForm = form(signal({ textInput: '', requiredInput: '' }), (path) => {
        required(path.requiredInput);
    });

    // submit() marks all fields as touched and only runs the action while the form is valid
    protected readonly saveCommand = command.action(() =>
        submit(this.exampleForm, async () => {
            await firstValueFrom(this._httpClient.post('/api/submit-data', this.exampleForm().value()));
            return undefined;
        })
    );
}
```

The form components include:

1. **Unsaved-Changes warning** with the `puiForm` directive
    - Placed next to Angular's `[formRoot]`
    - Enables dirty form navigation protection with `enableDirtyFormNavigationGuard` property

2. **Form Fields** with `pui-form-field` component
    - Provides consistent field layout and error handling
    - Displays the validator's own `message` first. For errors without a message, override the built-in text with
      `Messages.Validation_<Kind>` (for example, `Messages.Validation_Required`) in your labels or translations.
    - Configure it with `providePracticesTailwind({ forms: { ... } })` or `providePuiFormConfig(...)`, e.g.
      `hideInvalidIfUntouched`

3. **Input Types**
    - Text inputs: `<input puiInput type="text">` and `<textarea puiInput>`
    - Number inputs: `<input puiInput type="number">`
    - Date, month and year inputs: `<input puiInput type="date">` (`Date | null`), `type="month"`, `type="year"`
      (`number | null`). A text that is not a date, or a date outside of `min` / `max`, is reported as parse error of the
      field (`invalidDatePattern`, `minDate`, `maxDate`)
    - File inputs: `<input puiInput type="file">` (`File | null`; a string value is shown as file name)
    - Select without search: `<select puiInput>`, a native select styled with `appearance: base-select`; its value is the
      `value` string of the selected option ([story](./src/lib/select/select.stories.ts))
    - Select with search, multiple selection, option groups or a `SelectViewSource`: `<pui-combobox>`
      ([component](./src/lib/combobox/combobox.component.ts)), see [Selects](#selects)
    - Calendar: `<pui-calendar>` (`Date | null`)

4. **Checkboxes and Radio Buttons**
    - Individual checkboxes: `<pui-checkbox>` (`boolean`)
    - Checkbox groups: `<pui-checkbox-group>`
    - Radio button groups: `<pui-radio-button-group>`

5. **Buttons**
    - Submit buttons: `<button puiButton type="submit">`
    - Action buttons: `<button puiButton (click)="someAction()">`
    - Button variants: `variant="primary"`, `variant="secondary"`, `variant="danger"`, `variant="danger-primary"`
    - Button sizes: Standard and `large-round` for round buttons

For controls that expose models, use `[(value)]` outside forms or `[(checked)]` for the checkbox.

### Selects

Two select controls, both styled inside a `pui-form-field`:

- **Native select** (`<select puiInput>`, `PuiSelectDirective`) for a single value from a short static list. It is
  styled with `appearance: base-select` (customizable select, Chromium 135+, Safari 27+). An empty first option is the
  "no selection" entry, `<optgroup>` groups options, and options may contain markup.
- **`pui-combobox`** (`PuiComboboxComponent`, built on [Angular Aria](https://angular.dev/guide/aria/overview)) for
  search, multiple selection, grouping and view sources: `items`, `bindLabel`, `bindValue`, `groupBy`, `multiple`,
  `searchable`, `clearable`, `loading`, `placeholder`, `[puiSelectViewSource]`, `[(expanded)]`, and
  `[filterLocally]="false"` with `(searchTextChange)` for server-side search. Custom option markup goes into
  `<ng-template puiComboboxOption let-item let-selected="selected">`.

```html
<select puiInput>
    <option value=""></option>
    @for (type of types; track type.value) {
    <option [value]="type.value">{{ type.label }}</option>
    }
</select>

<pui-combobox [items]="foods" bindLabel="name" bindValue="id" [multiple]="true">
    <ng-template puiComboboxOption let-item>{{ item.name }} ({{ item.category }})</ng-template>
</pui-combobox>
```

The combobox uses the translation keys `Practices.Labels_Select_NotFound` (no results), `Practices.Labels_Select_Remove`
(button that removes a selected item) and `Practices.Labels_Pending` (loading). Keyboard behaviour follows the
WAI-ARIA combobox and listbox patterns.

### Data Display Components

#### Data Tables

Two layouts share one headless core, the same columns and the same behavior directives:

- `pui-table` renders a native `<table>` (column widths through `<colgroup>`).
- `pui-grid-table` renders a CSS grid with table/grid roles; `pui-row-layout` places cells in named areas over several
  lines, spans header groups and switches layouts by the width of the table (e.g. table-like when wide, cards when narrow).

Features are opt-in directives and components: sorting (single and multi), resizing, selection, pagination, column
visibility, pinning, global and column filters, row click, detail rows and infinite scroll. Table state is bound two-way
on the table (`[(puiSorting)]`, `[(selected)]`, `[(puiColumnSizing)]`, ...). See
[src/lib/table/ARCHITECTURE.md](src/lib/table/ARCHITECTURE.md), including how to write a custom feature.

```typescript
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PuiButtonDirective } from '../practices-ui-tailwind/lib/button/button.directive';
import { PUI_TABLE } from '../practices-ui-tailwind/lib/table';

type Person = { name: string; city: string; created: Date };

@Component({
    selector: 'app-people',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DatePipe, PuiButtonDirective, PUI_TABLE],
    template: `
        <pui-table [data]="people" caption="People" puiSelection="multi" [(selected)]="selected">
            <pui-table-toolbar><pui-column-visibility-menu /></pui-table-toolbar>
            <pui-selection-column />
            <pui-column name="name" label="Name" size="16rem" sortable resizable />
            <pui-column name="city" label="City" sortable />
            <pui-column name="created" label="Created">
                <span *puiCell="let person">{{ person.created | date }}</span>
            </pui-column>
            <button *puiRowActions="let person" type="button" puiButton size="small">Edit</button>
            <pui-table-pagination pageSize="20" />
        </pui-table>
    `,
})
export class PeopleComponent {
    readonly selected = signal<readonly Person[]>([]);
    readonly people: Person[] = [
        { name: 'Alex', city: 'Bern', created: new Date(2026, 0, 8) },
        { name: 'Sam', city: 'Basel', created: new Date(2026, 1, 17) },
    ];
}
```

For more examples, see the [table stories](./src/lib/table/table.stories.ts).

#### Expansion Panels

Expandable panels with auto-scroll capability:

```html
<pui-expansion-panel
    heading="Details"
    [isExpanded]="true"
    [disableScrollIntoView]="true"
    [enableContentScroll]="true"
    variant="default"
>
    <!-- Panel content here -->
    <p>Expansion panel content that can be toggled.</p>
</pui-expansion-panel>
```

### Display Components

#### Timeline Component

##### Overview

The `PuiTimelineComponent` is a standalone Angular component designed to create a vertical timeline layout. It organizes timeline items in a flexible column layout with customizable alignment options.

##### Features

- Flexible vertical layout with consistent spacing between items
- Configurable alignment for timeline items (`left` or `right`)
- Integrates seamlessly with `PuiTimelineItemComponent` for individual timeline entries
- Uses Tailwind CSS utility classes for styling
- Supports Angular standalone component architecture and OnPush change detection for performance

##### Usage

Import the component and use it to wrap `pui-timeline-item` components or any content you want to display in the timeline.

```html
<pui-timeline alignment="right">
    <pui-timeline-item>
        <p>Your timeline content here</p>
    </pui-timeline-item>
    <pui-timeline-item>
        <p>Another event</p>
    </pui-timeline-item>
</pui-timeline>
```

##### Related Components

- `PuiTimelineItemComponent`: Individual timeline item component that respects the alignment set by `PuiTimelineComponent` or can override it individually.

---

### Status Hub Component

The Status Hub component provides centralized management of application status feedback including loading indicators, error notifications, and success messages. It aggregates multiple concurrent operations and presents their status in a consistent user interface.

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PuiStatusHubComponent, PuiErrorStatusDirective } from '@nexplore/practices-ui-tailwind/status';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, PuiStatusHubComponent, PuiErrorStatusDirective],
    template: `
        <router-outlet></router-outlet>

        <!-- Add the Status Hub at the root level of your application -->
        <pui-status-hub position="bottom-right">
            <!-- Optional custom error template -->
            <ng-template puiIfErrorStatus let-status>
                <div class="custom-error">
                    An error occurred: {{ status.error?.message }}
                    <!-- You can add custom actions here -->
                </div>
            </ng-template>
        </pui-status-hub>
    `,
})
export class AppComponent {}
```

#### Key Features

1. **Busy State Management**: Displays loading indicators for operations in progress
    - Delayed spinner appearance to prevent flickering for quick operations
    - Full-screen blocking overlay for critical operations

2. **Toast Notifications**: Shows error and success messages in toast format
    - Automatic dismissal of success messages
    - Persistent error messages requiring user acknowledgment
    - Support for multiple concurrent notifications

3. **Status Categorization**: Applies appropriate visual treatment based on operation type
    - `action`: Generic operations
    - `action-save`: Save operations with appropriate messaging
    - `action-delete`: Delete operations with appropriate messaging
    - `query`: Data retrieval operations
    - `query-list`: List data loading operations

4. **Positioning Control**: Configurable notification position
    - `top-left`, `top`, `top-right`
    - `bottom-left`, `bottom`, `bottom-right`

5. **Integration with Command Pattern**: Works seamlessly with `@nexplore/practices-ng-commands`
    - Automatic status tracking for commands
    - Standardized success and error handling

#### Configuration Options

The Status Hub can be configured with various options:

```html
<pui-status-hub
    [statusHubConfig]="{
      maxVisibleEventCount: 3,
      messageEventTimeToLiveMs: 5000,
      busyAsSilentByDefault: false,
      disableLogErrorsToConsole: false
    }"
    [alertThrottleTimeMs]="100"
    [spinnerThrottleTimeMs]="2000"
    position="bottom-left"
>
</pui-status-hub>
```

#### Customizing Error Display

You can provide a custom template for error messages using the `puiIfErrorStatus` directive:

```html
<pui-status-hub>
    <ng-container *puiIfErrorStatus="let status">
        Etwas ist schief gelaufen!
        <pui-expansion-panel
            *ngIf="status.error?.stack ?? status.error?.message"
            caption="Details"
            class="flex-grow-0 text-black"
            [enableContentScroll]="true"
        >
            <code *ngIf="status.error.stack" class="whitespace-pre">
                {{ status?.error.stack ?? status.error?.message }}
            </code>
        </pui-expansion-panel>
    </ng-container>
</pui-status-hub>
```

#### Working with the Status Hub Service

The status hub observes commands, queries and list view sources. For example, a save command can report progress and failures without registering the operation by hand. Configure `provideHttpClient()` at the application root for the HTTP examples.

```typescript
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, submit } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import { firstValueFrom } from 'rxjs';
import { PuiButtonDirective } from '../practices-ui-tailwind/lib/button/button.directive';

@Component({
    selector: 'app-profile',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormField, PuiButtonDirective],
    template: `
        <label>Name <input [formField]="profile.name" /></label>
        <button type="button" puiButton [clickCommand]="save">Save</button>
    `,
})
export class ProfileComponent {
    private readonly http = inject(HttpClient);
    readonly profile = form(signal({ name: '' }));
    readonly save = command.action(() =>
        submit(this.profile, async () => {
            await firstValueFrom(this.http.post('/api/profile', this.profile().value()));
        })
    );
}
```

Use `command.query.withSignalTrigger` for loading a record when its ID changes. For a server-paged table, pass a `TableViewSource` to `[puiTableViewSource]`. Both report their operations through the same status hub.

### Dialogs and Popups

The library provides flexible dialog components for user interactions:

#### Modal Dialogs

Simple modal dialog example:

```typescript
// Open a modal dialog
const dialogRef = this._modalService.open(YourModalComponent, {
    data: { parameter: 'value' },
});

// Handle the result when closed
dialogRef.closed.subscribe((result) => {
    if (result) {
        // Handle result
    }
});
```

```html
<!-- Modal content component template -->
<pui-modal>
    <pui-modal-title>Modal Title</pui-modal-title>
    <pui-modal-subtitle>Modal Subtitle</pui-modal-subtitle>
    <div puiModalContent>Modal content here</div>
    <button puiModalFooterAction puiButton>Close</button>
</pui-modal>
```

For more examples, see the [Popup stories](./src/lib/popup/popups.stories.ts).

#### Action Dialogs

Copy `popup` with `add-component`. A confirmation runs its action only when the user confirms. Cancelling returns `false`. A rejected action leaves the dialog open for another attempt.

```typescript
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PuiActionDialogService } from '../practices-ui-tailwind/lib/popup/action-dialog.service';
import { PUI_DIALOG_PRESETS } from '../practices-ui-tailwind/lib/popup/action-dialog.types';

@Component({
    selector: 'app-delete',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<button type="button" (click)="confirmDeletion()" [disabled]="deleted()">Delete</button>`,
})
export class DeleteComponent {
    private readonly dialog = inject(PuiActionDialogService);
    readonly deleted = signal(false);

    async confirmDeletion() {
        const result = await this.dialog.showAsync(PUI_DIALOG_PRESETS.confirmDelete(() => Promise.resolve(true)));
        if (result) this.deleted.set(true);
    }
}
```

For more examples, see the [Action Dialog stories](./src/lib/popup/action-dialog.stories.ts).

### Side Overlay Panel

The **Side Overlay Panel** is a reusable, service-driven slide-in panel component. It enables contextual overlays (e.g., detail views, forms, or history) without navigating away from the main UI. Built using Angular CDK overlays and standalone APIs.

#### Basic Usage

Inject the service in a component and pass the panel content when opening it.

```ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PuiSideOverlayPanelService } from '../practices-ui-tailwind/lib/side-overlay-panel/side-overlay-panel.service';
import { SettingsComponent } from './settings.component';

@Component({
    selector: 'app-settings-panel',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<button type="button" (click)="show()">Settings</button>`,
})
export class SettingsPanel {
    private readonly sideOverlay = inject(PuiSideOverlayPanelService);

    show() {
        this.sideOverlay.open({ titleKey: 'settings.title', content: SettingsComponent });
    }
}
```

### Additional Features

#### Side Navigation

A collapsible side menu with multi-level navigation:

```html
<pui-side-navigation [open]="true">
    <!-- Primary navigation pane -->
    <pui-side-navigation-pane>
        <!-- Basic navigation item -->
        <pui-side-navigation-item [showAsHomeIcon]="true" routerLink="/home"> Home </pui-side-navigation-item>

        <!-- Expandable item with children -->
        <pui-side-navigation-item [canExpand]="true" [expanded]="isExpanded" (click)="isExpanded = true">
            Users
        </pui-side-navigation-item>
    </pui-side-navigation-pane>

    <!-- Secondary navigation pane shown when Users is expanded -->
    <pui-side-navigation-pane [canClose]="true" [open]="isExpanded" heading="Users">
        <pui-side-navigation-item routerLink="/users/list">All Users</pui-side-navigation-item>
        <pui-side-navigation-item routerLink="/users/add">Add User</pui-side-navigation-item>
    </pui-side-navigation-pane>
</pui-side-navigation>
```

For auto-generating from routes:

```html
<pui-side-navigation [useRouterConfig]="routes" [open]="true"></pui-side-navigation>
```

For more examples, see the [Side Navigation stories](./portal/src/lib/side-navigation/side-navigation.stories.ts).

#### Drop-down Button

Button with drop-down menu:

```html
<pui-dropdown-button
    label="Options"
    [options]="[

    { labelContent: 'Option 1', routerLink: '/path1' },
    { labelContent: 'Option 2', onClickHandler: () => handleClick() }
  ]"
>
</pui-dropdown-button>
```

#### Flyout Components

Flyouts are context-sensitive panels that appear next to an element:

```typescript
import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { PuiFlyoutService } from '../practices-ui-tailwind/lib/popup/flyout.service';
import { FlyoutContentComponent } from './flyout-content.component';

@Component({
    selector: 'app-flyout-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<button type="button" #flyoutButton (click)="openFlyout()">Details</button>`,
})
export class ExampleComponent {
    private readonly _flyoutService = inject(PuiFlyoutService);

    readonly flyoutButtonRef = viewChild.required<ElementRef<HTMLElement>>('flyoutButton');

    openFlyout(): void {
        this._flyoutService.open(
            FlyoutContentComponent,
            {
                data: { parameter: 'value' },
                showArrowTips: true, // Arrow pointing to button
                preferredPosition: {
                    originX: 'start',
                    originY: 'bottom',
                    overlayX: 'start',
                    overlayY: 'top',
                },
            },
            this.flyoutButtonRef().nativeElement
        );
    }
}
```

```html
<!-- Flyout content component template -->
<pui-flyout>
    <div puiFlyoutTitle>Flyout Title</div>
    <div puiFlyoutContent>Content here</div>
    <button puiButton puiFlyoutFooterAction>Close</button>
</pui-flyout>
```

For more examples, see the [Popup stories](./src/lib/popup/popups.stories.ts).

#### Sticky Elements

Create elements that stick to the viewport during scrolling:

```html
<!-- Basic usage: stick to top of viewport -->
<div puiSticky [puiStickyThresholdPx]="0">This content will stick to the top of the viewport</div>
```

Key features:

- Stick to any edge: `puiStickyDir="top|bottom|left|right"`
- Custom offset: `[puiStickyThresholdPx]="64"` (in pixels)
- Apply classes conditionally: `puiStickyClass="my-sticky-class"`

For more examples, see the [Sticky directive source](./src/lib/util/sticky.directive.ts).

#### In-page Search

Simple search functionality within the current page:

```html
<pui-inpage-search placeholder="Search on this page..." label="Page search"> </pui-inpage-search>
```

You can customize with additional options:

```html
<!-- With loading state -->
<pui-inpage-search [loading]="isSearching()"> </pui-inpage-search>

<!-- Two-way binding of the search term (or bind a Signal Forms field with [formField]) -->
<pui-inpage-search [(value)]="searchTerm"> </pui-inpage-search>
```

For more examples, see the [In-page Search stories](./portal/src/lib/inpage-search/inpage-search.stories.ts).
