# Practices.Ui.Tailwind

Component library built with Angular and Tailwind CSS.

**Components are added as source to your own app**, like shadcn/ui: `ng add @nexplore/practices-ui-tailwind` sets up Tailwind CSS, the theme and the providers, `ng g @nexplore/practices-ui-tailwind:add-component --names <component>` copies the components you need. See [Installation](#installation).

See [Schematics Readme](./schematics/README.md) for more details on tooling.

[Feedback](./src/lib/feedback/README.md) is opt-in. Compose the picker, review sheet and submission destinations or use the default flow.

## Actions and tool views

Use `PuiActionRegistry` for palette commands, shortcuts, menus and toolbar actions. [Define a lookup](./docs/agent/actions.md#portable-tools-and-signal-forms) with `defineAppTool` from `/agent`. It needs a name, description, input schema and `read` function. For changes, pair `propose` with a review `view` and a separate `commit`. Browser registration is opt-in through `/agent/webmcp`. A [typed lazy import](./docs/agent/actions.md#typed-views) connects the tool to its Angular view. Use `injectPuiToolView` from `/mcp-app` to validate incoming data with the same schemas.

[Actions, proposals and generated sources](./docs/agent/actions.md) covers the contracts and optional packages. [Run the local example](../samples-tailwind/README.md) to try the shared actions and the two MCP packages.

## Chat

Use `PuiChatController` with your model and tool sources. Compose messages, approvals, suggestions, status and a Signal Forms prompt from the main entry. Add `/chat-endpoint`, `/chat-mcp`, `/mcp-app-host`, `/chat-markdown` or `/chat-testing` where needed.

[Chat with tools](./docs/agent/chat.md) covers the model contract, event stream, host safeguards and replaceable parts. [Floating and pinned layouts](./docs/agent/chat.md#floating-and-pinned-layouts) use one conversation across pages. Run `npm run start:agent` from `ng` and open [Agent chat](http://localhost:3001/agent-chat). Compare Select and Combobox in a live MCP view, inspect their Angular APIs and templates, then save examples to the guide after review.

## Component readiness

The [component inventory](../samples-tailwind/src/app/guide/component-index.ts) records readiness for each public component and directive. Rate the reliability of the supported behavior, not the number of features.

- **Experimental** (default): the design, API or behavior may still change.
- **Preview**: usable in applications, with feedback and edge cases still under review.
- **Stable**: the API, interactions, accessibility, responsive layouts and themes have been reviewed. A close KTBE equivalent can retain its established behavior, as Step box does.
- **Deprecated**: still available. Specify a `replacement` guide entry so the example can link to the recommended alternative.

Search for a readiness name to filter the guide. The directory marks exceptions to the experimental default. Examples and workpanes show the rating. A group shows the strongest warning: deprecated, experimental, preview, then stable. Tutorials without a component have no rating.

## Overview

This library provides a comprehensive set of Angular components, directives, and services. It uses Tailwind CSS for styling and Angular CDK for enhanced functionality.

## Type safety

The library builds with TypeScript `strict` and Angular `strictTemplates`. Preserve the caller's types across public APIs, templates and lazy imports. Validate external data before exposing it to a component. For generic APIs, test both a valid consumer and the calls the compiler must reject.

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

See the [review story](./src/lib/change-review/change-review.stories.ts) for independent diff previews and the [shortcut editor](../samples-tailwind/src/app/guide/bulk-review-demo.ts) for editing and applying a batch.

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

### Form Components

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

- Angular 22 (`>=22.0.0 <23.0.0`), Angular CDK and Angular Aria 22.3 or later (`@angular/cdk`, `@angular/aria`), Tailwind CSS 4 (`>=4 <5`), `@ngx-translate/core` 17
- a browser with customizable select (`appearance: base-select`: Chromium 135+, Safari 27+) for the native select
- a global **CSS** stylesheet (Tailwind CSS 4 does not process Sass/Less)

## Installation

The [shadcn/ui](https://ui.shadcn.com/docs/cli) source-copy workflow starts with `ng add`. Add components **as source code** to your app and import them locally. The package supplies `providePracticesTailwind()` and the configuration tokens. When using the packaged agent or chat integrations, import the registry, controller and their standalone parts from the same package so they share a single runtime instance.

```bash
ng add @nexplore/practices-ui-tailwind
```

`ng add` copies no component. It

1. copies the theme (`theme.css`, choose another one with `--theme theme-nexplore.css`) and the base styles
   (`base.css`, `utilities.css`, `animations.css`) to `src/practices-ui-tailwind/` (change it with `--dest`)
2. adds the Tailwind CSS setup to your global stylesheet: `@import 'tailwindcss'`, the theme, the base styles and a
   `@source` for the folder of the copied components. If the app has no global stylesheet, one is created and
   registered in `angular.json`. For a Sass/Less app a separate CSS entry (`src/practices-ui-tailwind/styles.css`) is
   added in front of your styles, because Tailwind CSS 4 does not process Sass/Less
3. adds the `@tailwindcss/postcss` plugin to `.postcssrc.json` (created if needed) and `tailwindcss`,
   `@tailwindcss/postcss` and `postcss` to the `devDependencies`
4. adds to the root providers (`app.config.ts`), each only if the app does not call it yet; skip all of them with
   `--skip-provider`:
    - `providePracticesTailwind()`
    - `provideTranslateService(...)` with `PracticesTailwindTranslateLoader`, which serves the English and German
      default texts of the components (`Practices.*` keys)
    - `providePractices()` from `@nexplore/practices-ui` (title service used by the side navigation and breadcrumbs)

An app with its own translations merges `PRACTICES_TAILWIND_TRANSLATIONS[lang]` (exported by the package) into what its
loader returns; keys the app translates itself win.

Running `ng add` again changes nothing that is already set up and keeps the destination of the first run.

In a workspace with several applications, pass the application to every schematic with `--project <name>`. Each
application keeps its own setup and its own record of the copied files (`.practices-ui/<project>.hashdb.json`).

### Adding components

```bash
ng g @nexplore/practices-ui-tailwind:add-component --names button
ng g @nexplore/practices-ui-tailwind:add-component --names header,footer,side-navigation
ng g @nexplore/practices-ui-tailwind:add-component --all
```

Every selected component is copied with the files it depends on (other components, utilities, templates and
styles); imports between them become relative paths. The stylesheet of a component (for example
`lib/button/button.css`) is imported from your global stylesheet, below the existing imports. Missing npm packages the components need are added to the
`dependencies`. A file that already exists is never overwritten. The copied sources use signal inputs and compile with
the default `strict` and `strictTemplates` settings of a new Angular app.

`providePracticesTailwind()` from the package confirms discarding unsaved changes with the browser dialog. Once the
`popup` component is added, use `providePracticesTailwind()` from the copied `lib/providers` folder instead to get the
styled confirmation dialog.

### Manual setup

```bash
npm install @nexplore/practices-ui-tailwind tailwindcss @tailwindcss/postcss postcss
```

`.postcssrc.json`

```json
{ "plugins": { "@tailwindcss/postcss": {} } }
```

`src/styles.css`

```css
@import 'tailwindcss';
@import './practices-ui-tailwind/theme.css'; /* tokens, copied from the package */
@import './practices-ui-tailwind/base.css';
@import './practices-ui-tailwind/utilities.css';
@import './practices-ui-tailwind/lib/button/button.css'; /* one import per copied component stylesheet */
@import './practices-ui-tailwind/animations.css';
@source './practices-ui-tailwind';
```

To use the theme and the styles of every component from the package without copying them, import the package's
complete stylesheet instead of `tailwindcss` (it imports Tailwind CSS itself):

```css
@import '@nexplore/practices-ui-tailwind/styles.css';
@source './practices-ui-tailwind';
```

See [THEMING.md](THEMING.md) for the three-layer design-token system (primitives, semantic tokens, component tokens), dark mode (`.dark` / `data-theme="dark"`), and custom themes via CSS variables.

In the guide, Appearance switches theme, layout and color mode independently. Classic is compact, Nexplore is intermediate and KTBE is spacious. Selecting Sidebar, Top navigation, Workpanes or Touch changes navigation, not the theme. Coarse pointers get larger targets automatically. Storybook’s Touch preset explicitly requests generous spacing with `data-experience="touch"`; Desktop uses the theme defaults.

### Keeping copied components up to date

```bash
ng g @nexplore/practices-ui-tailwind:update-components            # every component that was added before
ng g @nexplore/practices-ui-tailwind:update-components --names header,footer
ng g @nexplore/practices-ui-tailwind:update-components --dry-run  # only show what would change
ng g @nexplore/practices-ui-tailwind:update-components --apply all # replace local changes as well
```

Files you did not change are updated. Files you changed are kept (`--apply auto`, the default): the schematic prints
the changes of the library as a diff, so you can merge them by hand. With `--apply all` your changes are replaced, and
the replaced lines are printed as a diff as well.

## Usage

### Basic Setup

The examples below import components from `@nexplore/practices-ui-tailwind` for brevity. In an app, import them from the folder they were copied to (e.g. `./practices-ui-tailwind/lib/shell/shell.component`); only `providePracticesTailwind`, `FORM_CONFIG`, `providePuiFormConfig`, `PUIBE_MODAL_CONFIG`, and `SELECTION_CONFIG` come from the package.

Configure the library in your application's bootstrap process:

```typescript
// app.config.ts
import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePractices } from '@nexplore/practices-ui';
import { providePracticesTailwind } from './practices-ui-tailwind/lib/providers/practices-tailwind.providers'; // or from the package before `popup` is added
import { provideTranslateService } from '@ngx-translate/core';

import { APP_ROUTES } from './app.routes';

export const appConfig: ApplicationConfig = {
    providers: [
        provideZonelessChangeDetection(),
        provideRouter(APP_ROUTES),
        provideTranslateService(),
        // Configure the core Practices services
        providePractices({
            titleServiceConfig: {
                titleTransformer: (title) => title + ' | My Application',
                autoSetBreadcrumbTitle: true,
                localize: true,
            },
        }),
        // Enable the Nexplore Practices Tailwind UI components
        providePracticesTailwind(),
    ],
};
```

### Application Shell Setup

The library provides a comprehensive shell layout including header, footer, and navigation components:

```typescript
// app.component.ts
import { Component } from '@angular/core';
import {
    PuiShellComponent,
    PuiHeaderComponent,
    PuiHeaderDirective,
    PuiFooterComponent,
    PuiFooterDirective,
    PuiStatusHubComponent,
    // Import other needed components
} from '@nexplore/practices-ui-tailwind';
import { PuiGlobalDirtyGuardDirective } from '@nexplore/practices-ng-dirty-guard';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        PuiShellComponent,
        PuiHeaderComponent,
        PuiHeaderDirective,
        PuiFooterComponent,
        PuiFooterDirective,
        PuiStatusHubComponent,
        PuiGlobalDirtyGuardDirective,
        // Add other imports
    ],
    template: `
        <pui-shell [stickyBreadcrumbs]="true">
            <pui-header puiHeader logoLink="/" logoImage="/assets/logo.svg" logoCaption="My Application">
                <!-- Header content here -->
            </pui-header>

            <main>
                <!-- Add the puiGlobalDirtyGuard directive to protect navigation when forms have unsaved changes -->
                <router-outlet puiGlobalDirtyGuard></router-outlet>
            </main>

            <pui-footer puiFooter>
                <span puiFooterCopyright>© 2025 - My Organization</span>
                <!-- Footer links -->
            </pui-footer>
        </pui-shell>

        <pui-status-hub></pui-status-hub>
    `,
})
export class AppComponent {
    // Component logic
}
```

#### Navigation Protection with Global Dirty Guard

The `puiGlobalDirtyGuard` directive provides built-in protection for forms with unsaved changes. When applied to a router-outlet, it will:

1. Detect forms with unsaved changes (dirty state) in the current route
2. Prompt users with a confirmation dialog when they attempt to navigate away from a page with unsaved changes
3. Allow users to either cancel navigation or proceed and discard changes

```html
<!-- Apply the directive to your router-outlet -->
<router-outlet puiGlobalDirtyGuard></router-outlet>
```

### Form Components

The form controls are native [Signal Forms](https://angular.dev/guide/forms/signals/overview) controls
(`FormValueControl` / `FormCheckboxControl` of `@angular/forms/signals`). Bind them with the `[formField]` directive;
the `pui-form-field` around a control reads the state of that field (required marker, validation messages, disabled,
pending). Import the components you use, there are no bundle modules:

```typescript
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, submit } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import {
    PuiButtonDirective,
    PuiFormDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiNoticeDirective,
} from '@nexplore/practices-ui-tailwind';
import { firstValueFrom } from 'rxjs';

@Component({
    selector: 'app-example-form',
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
    - Supports labels, notices, and validation messaging: an error is shown with its `message`, otherwise with the
      translation key `Messages.Validation_<Kind>` (e.g. `Messages.Validation_Required`)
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

The controls also work without a form: bind their `value` (or `checked`) model with `[(value)]`.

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
    <option [ngValue]="null"></option>
    @for (type of types; track type.value) {
    <option [ngValue]="type.value">{{ type.label }}</option>
    }
</select>

<pui-combobox puiInput [items]="foods" bindLabel="name" bindValue="id" [multiple]="true">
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
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PUI_TABLE, PuiButtonDirective, TableViewSource } from './practices-ui-tailwind';

@Component({
    selector: 'app-people',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DatePipe, PuiButtonDirective, PUI_TABLE],
    template: `
        <pui-table [puiTableViewSource]="people" caption="People" puiSelection="multi" [(selected)]="selected">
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
    private readonly _api = inject(PeopleApi);
    readonly selected = signal<readonly Person[]>([]);
    readonly people = new TableViewSource<Person>({ columns: ['name', 'city', 'created'] }, (params) =>
        this._api.load(params)
    );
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
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PuiStatusHubComponent, PuiErrorStatusDirective } from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-root',
    standalone: true,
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

The Status Hub integrates seamlessly with commands, queries, and list view sources from the Practices libraries. You should not use the StatusHubService's register method directly - instead, use the higher-level abstractions:

```typescript
import { Component, inject, input, signal } from '@angular/core';
import { form, submit } from '@angular/forms/signals';
import { command } from '@nexplore/practices-ng-commands';
import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { tableViewSource } from '@nexplore/practices-ng-list-view-source';
import { formGroup } from '@nexplore/practices-ng-forms';

@Component({
    // ...
})
export class MyComponent {
    private readonly _httpClient = inject(HttpClient);

    // Command patterns that work automatically with Status Hub:

    // 1. Action command - already configured with appropriate status defaults
    protected readonly saveCommand = command.action(() => this._httpClient.post('/api/data', {/* your data */}));

    // 2. Signal-triggered query - for data that depends on an input
    public readonly idSignal = input.required<string>({ alias: 'id' });
    protected readonly itemQuery = command.query.withSignalTrigger(this.idSignal, (id) =>
        this._httpClient.get(`/api/items/${id}`)
    );

    // 3. Delete command - automatically uses action-delete status category
    protected readonly deleteCommand = command.actionDelete((id: string) =>
        this._httpClient.delete(`/api/items/${id}`)
    );

    // 4. Form submission - submit() of Signal Forms marks all fields as touched and only runs while the form is valid
    protected readonly userForm = form(signal({ name: '', email: '' }));
    protected readonly submitFormCommand = command.action(() =>
        submit(this.userForm, async () => {
            await firstValueFrom(this._httpClient.post('/api/users', this.userForm().value()));
            return undefined;
        })
    );

    // 5. Data tables - status handling already configured
    protected readonly filterForm = formGroup.withBuilder(({ control }) => ({
        searchTerm: control<string | null>(null),
    }));
    protected readonly usersTableSource = tableViewSource.withFilterForm({
        filterForm: this.filterForm,
        loadFn: (params) => this._httpClient.get('/api/users', { params }),
        columns: {
            name: { columnLabelKey: 'user.name', sortable: true },
            email: { columnLabelKey: 'user.email', sortable: true },
        },
    });

    // You can customize status options when needed (but defaults are usually sufficient)
    protected readonly customizedCommand = command.action(
        () => this._httpClient.post('/api/important-data', {/* data */}),
        {
            status: {
                progressMessage: 'Processing critical data...',
                blocking: true, // Show a blocking overlay during execution
            },
        }
    );

    // Usage in templates:
    // <button puiButton [clickCommand]="saveCommand">Save</button>
    // <ng-container *puiAwaitQuery="itemQuery; let item">{{ item.name }}</ng-container>
    // <pui-table [tableViewSource]="usersTableSource">...</pui-table>
}
```

This approach ensures that status information is properly tracked and displayed in the Status Hub automatically.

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

For more examples, see the [Popup stories](./src/lib/popup/popups.stories.ts) and [sample implementation](../samples-tailwind/src/app/practices-ui-tailwind-samples/popups/modal.component.ts).

#### Action Dialogs

Pre-configured dialogs for common actions like confirmations:

```typescript
import { Component, inject } from '@angular/core';
import { PuiActionDialogService, PUIBE_DIALOG_PRESETS } from '@nexplore/practices-ui-tailwind';

@Component({
    // ...
})
export class ExampleComponent {
    private readonly _actionDialog = inject(PuiActionDialogService);

    // Using showAsync with predefined presets
    async confirmDeletion() {
        const result = await this._actionDialog.showAsync(PUIBE_DIALOG_PRESETS.confirmDelete(() => this.deleteItem()));
    }

    // Using createShowCommand for template binding
    protected readonly deleteCommand = this._actionDialog.createShowCommand(
        PUIBE_DIALOG_PRESETS.confirmDelete((item) => this.deleteItem(item.id))
    );

    private deleteItem(id?: string) {
        // Implementation
        return Promise.resolve(true);
    }
}
```

For more examples, see the [Action Dialog stories](./src/lib/popup/action-dialog.stories.ts).

### Side Overlay Panel

The **Side Overlay Panel** is a reusable, service-driven slide-in panel component. It enables contextual overlays (e.g., detail views, forms, or history) without navigating away from the main UI. Built using Angular CDK overlays and standalone APIs.

#### Basic Usage

Using Angular's `inject()` function:

```ts
import { inject } from '@angular/core';
import { PuiSideOverlayPanelService } from './side-overlay-panel.service';
import { SettingsComponent } from './settings.component';

const sideOverlay = inject(PuiSideOverlayPanelService);

sideOverlay.open({
    titleKey: 'settings.title',
    content: SettingsComponent,
});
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
import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { PuiFlyoutService } from '@nexplore/practices-ui-tailwind';

@Component({...})
export class ExampleComponent {
  private readonly _flyoutService = inject(PuiFlyoutService);

  @ViewChild('flyoutButton', { read: ElementRef, static: true })
  flyoutButtonRef: ElementRef<HTMLElement>;

  openFlyout(): void {
    this._flyoutService.open(
      FlyoutContentComponent,
      {
        data: { parameter: 'value' },
        showArrowTips: true, // Arrow pointing to button
        preferredPosition: {
          originX: 'start', originY: 'bottom',
          overlayX: 'start', overlayY: 'top'
        }
      },
      this.flyoutButtonRef.nativeElement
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
