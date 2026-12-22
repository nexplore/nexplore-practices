# Threat model

## What this project does and where untrusted input enters

Nexplore Practices is a set of reusable Angular libraries (npm `@nexplore/practices-*`) in `ng/`, not a deployed
application. Downstream Angular business applications consume them. A flaw here affects every application that
uses the affected component in its normal, documented way.

Treat these as attacker-controlled:

- Any value that can come from end users or the backend and is rendered or used as a URL (dialog messages,
  navigation links, list/filter state, form values, log configuration read from `localStorage`).

Trusted: application configuration, the developer who writes the consuming application's code, route definitions,
and deployment operators.

## Components that matter most / least

Most important:
- Angular `ng/practices-ui*`: XSS through HTML bindings (e.g. dialogs with `treatMessageAsHtml`) and unsafe URLs
  (`javascript:`) in navigation, `href`, `window.open` and `window.location`.

Lower priority (still in scope):
- The other `ng/practices-ng-*` utility libraries.
- The sample apps `ng/samples` and `ng/samples-ktbe`. They are not deployed for production, but developers copy their
  patterns into applications, so an insecure usage pattern demonstrated there matters. Report the sample issue
  together with the library behavior it relies on.

Out of scope:
- Storybook stories, `ng/tools` (Nx generators), `build/` (NUKE build), `.github/`, `docs/`, and test projects,
  except as a place to put reproducers.
- Vulnerabilities in third-party dependencies (Angular, RxJS, Clarity …), unless this code uses them in an insecure
  way.

## How to exercise it

- The image builds all Angular projects, including the sample apps. Source is in `/src`.
- `practices-test-ng` runs the Jest tests of all Angular projects offline (pass extra Nx arguments, e.g.
  `--projects=practices-ui-ktbe`).
- No network access: use only the npm packages already restored in the image.

## How you rate severity

Rate by impact on a typical consuming application that uses the component as documented, with default options:
- **Critical**: remote code execution in a consuming app, reachable through the library's default behavior.
- **High**: stored or reflected XSS from a library component with default settings, or reading or changing data the
  caller should not have access to.
- **Medium**: information disclosure that needs a non-default but plausible setting, denial of service from a single
  input, sensitive data in logs.
- **Low**: defense-in-depth improvements, or issues that require the trusted application developer to misuse an
  API in an unusual way.

Behavior that only exists when a developer deliberately opts into an unsafe option (e.g. `treatMessageAsHtml`
with unsanitized user input) is at most Low, unless the documentation or defaults steer developers into it.

## Reports and patches

For each finding, include: affected file/line, the entry point in a consuming app, required configuration, a
self-contained reproducer (preferably a Jest spec next to the affected Angular component), expected vs. observed
behavior, and the impact. Suggest a minimal patch plus a regression test. Do not change public API signatures unless
necessary.

## Anything to leave alone

- Known vulnerable or outdated dependency versions reported only from version numbers (dependency
  updates are handled separately).
- Missing security features that belong to the consuming application (authentication setup, CSP/security headers,
  rate limiting), unless a library component actively weakens them.
