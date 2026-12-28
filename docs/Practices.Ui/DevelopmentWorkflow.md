# Development Workflow

The Angular libraries and the samples are all part of the same Angular Workspace.

Incorporate samples for each new functionality you build. It helps with implementing the functionality and to increase maintainability in the future.

## Build and Start

To get things running, you have to decide which samples you want to run, NX will automatically build the dependencies:

Samples (Clarity):

- Run the Samples: `npm run start-clarity`

Samples (Kanton Bern):

- Run the Samples: `npm run start-ktbe`

Run `npm run start-tw` for the [Tailwind component guide](../../ng/samples-tailwind).
Its themes use shared [Tailwind 4 theme variables](../../ng/practices-ui-tailwind/THEMING.md).

## Run Tests

You can run all Unit Tests by executing `npm test`. You can add the library specific names after it to only execute tests for a specific project.

### Visual regression tests (Practices.Ui.KtBE)

Changes that may affect the look of the KtBE components (upgrades of Angular or Tailwind, refactorings of templates or styles) can be verified by comparing screenshots of every Storybook story against a release, e.g. `npm run visual:compare -- 12.1.2 --node 22.14.0`. See [ng/visual-tests/README.md](../../ng/visual-tests/README.md).

## Lint

Execute `npm run lint` before you issue a PR to ensure that the code fulfills our conventions.

## Practices.Ui.KtBE Do's and Don'ts

### Styling Approach
- DO use Tailwind classes as the primary way to style your elements
- DO use `@apply` when authoring components to improve readability and maintainability
- When styling the root of a component, use `:where(puibe-component-name)` in combination with `ViewEcapsulation.None`, so the internal styles can be easily be overridden from the outside.
- DO set the `display` of a component root in the `components` layer, e.g. `styles: '@layer components { :host { display: table-cell; } }'`, not as a host class. Tailwind 4 sorts `hidden` before `inline-*`, `table-*` and `list-item`, so a host class like `table-cell` would win against `hidden` on the element. For attribute directives, add a marker class to the host (e.g. `puibe-button`) and set the display of that class as a base rule in the KTBE preset (`tailwind.config.cjs`). Not an attribute selector: Angular does not add the attribute when the directive is used as a host directive.
- AVOID using `@HostBinding("className")`
    - For static styles on the component root, use `@apply`
    - For dynamic styles on the component root, use `data-attributes`
- AVOID declaring custom CSS classes unless necessary
- DO use arbitrary values, properties or variants when the concrete value, CSS property, or CSS modifier is not covered by Tailwind or the Theme

### Data Attributes
- DO follow the [data-attributes](https://www.w3schools.com/TAGS/att_data-.asp) convention when custom styles beyond Tailwind are needed

### Style Sharing and Reusability
- DO share styles by extracting components or directives in Angular

- DO configure new theme values (colors, font sizes, spacing, ...) and base styles in the KTBE preset `practices-ui-ktbe/tailwind.config.cjs`, so that they are shipped to consuming applications (the library uses Tailwind CSS 4 with the JavaScript preset loaded through `@config`)
- DO configure new utility classes, component classes or variants using the Tailwind plugin system for styles used across components
