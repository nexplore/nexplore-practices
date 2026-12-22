# Versioning Strategy

The versioning of Nexplore.Practices is not bound to specific release policies of frameworks like Angular.

All packages from this repository are released in sync, even if certain packages have not changed.
You can track changes of specific packages in the [Changelog](../CHANGELOG.md).
This simplifies the reasoning regarding compatibility between the different packages.
The .NET packages (`Nexplore.Practices.*`) are versioned and released independently in the
[nexplore-practices-dotnet](https://github.com/nexplore/nexplore-practices-dotnet) repository.

## Version Format

`MAJOR.MINOR.PATCH`

-   MAJOR: Breaking changes (e.g., API removal, behaviour changes, dropped platform support)
-   MINOR: Backwards-compatible feature additions
-   PATCH: Backwards-compatible bug fixes

## Major Dependencies Policy

We use different framework versions in our consuming projects that use Nexplore.Practices. It is not feasible for every project to upgrade to the next major version of Angular after someone updated Nexplore.Practices to make use of those new versions for a specific project.

To allow consuming projects to keep up with newer versions of Nexplore.Practices without having to follow each major framework update, we aim to make those important updates in a way that keeps the library compatible with projects that depend on it for a longer period of time.

If this is not possible or we want to drop support for an older version, this results in a breaking change and an imminent major version bump.

### Angular

Changing the version that the samples are using does not mean that every consuming project must use of this version.
In a project that uses Nexplore.Practices, referencing a newer version of Angular than the version Nexplore.Practices depends on, means widening the peer dependencies of the packages to allow for newer versions, as long as the defined version range is compatible. This does not mean that the samples projects need to update to the newest supported version of the widened dependency at this point.

We aim to keep compatibility with the **3 most current** Angular versions ([as defined in their supported versions](https://angular.dev/reference/releases#actively-supported-versions)) as we want to update our projects to have such an Angular version at all time.

The peer ranges of the packages define which Angular versions are actually supported (currently Angular 21.2 and 22). The packages are built with the newest supported Angular version. Older versions in the peer range are checked by one compatibility app per version in `ng/compat/` (currently [Angular 21](../ng/compat/angular-21/README.md)), which the CI builds and tests against the packed libraries.

## Best Practices

-   Clearly document breaking changes in the changelog by prepending the change with `_BREAKING_`
-   Group breaking changes to prevent multiple major version bumps in short succession
