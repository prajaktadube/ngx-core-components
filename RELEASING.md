# Release and migration policy

## Supported Angular versions

The supported Angular range is defined by the library's `@angular/core` peer
dependency in `projects/ngx-core-components/package.json`. Keep that range, the
workspace and library package versions, and both README version statements in
sync. `npm run metadata:check` verifies these values and the documented secondary
entry-point catalog.

## Versioning and compatibility

Releases follow Semantic Versioning:

- **Patch:** backward-compatible fixes with no public API changes.
- **Minor:** backward-compatible features, components, and secondary entry points.
- **Major:** breaking changes to public components, inputs, outputs, exported
  types, providers, or supported Angular versions.

Prefer deprecation before removal when practical. A deprecation must identify the
replacement and the release in which removal is expected. Keep public selectors
and defaults backward-compatible unless the change is documented as breaking.

## Migration notes

Every major release must include an upgrade section in the changelog or release
notes. For each breaking change, document:

1. The affected component, entry point, or API.
2. The old usage and its replacement.
3. Any behavior or Angular-version change consumers need to account for.
4. A migration example when the change requires code updates.

New required translation keys or changes to persisted grid-view schemas are public
API changes and must be called out explicitly.

## Release verification

Run the same checks required by CI before publishing:

```bash
npm ci
npm run metadata:check
npm run lint
npm run build:lib
npm run build:demo
npm run size
npm run test:lib:ci
npm run test:demo:ci
npm run build-storybook
npm run test:consumer
```

CI additionally runs the packed-consumer compatibility check against Angular
20 and 21; Angular 19 is covered by the default `test:consumer` command.

Every branch push runs CI; a local commit starts GitHub Actions only after the
branch is pushed. To release accumulated commits, first ensure the desired
version is not already published, then open **Actions → Release Package → Run
workflow**, select the branch to release, and enter the new version (without
the `v`). The workflow updates the root and library package versions and lock
file, then commits that version bump to the selected branch. It runs the full
checks and Angular compatibility matrix on the versioned commit, publishes the
verified tarball to npm, and creates a `vX.Y.Z` GitHub Release with generated
notes after a successful publish. The workflow run therefore releases the
selected branch's current commit, including all commits already pushed to it.

The Actions `GITHUB_TOKEN` must be allowed to push to the selected branch. If
the checks fail after the version bump, that bump commit remains on the branch;
fix the failure, push the fix, and rerun using the same version.

Pushing a `vX.Y.Z` tag remains supported and runs the same verification and
publishing checks. The workflow checks formatting for changed project source
files since the previous release; if there is no previous release tag, that
incremental check is skipped. The incremental formatter reports and skips files
that were already unformatted at the baseline, so existing formatting debt is
not treated as a new regression. Configure the GitHub `npm-release` environment
for maintainer approval and provide an `NPM_TOKEN` environment or repository
secret. CI does not automatically publish or change package versions. This
project does not currently use npm trusted publishing/OIDC.

No release or publication is performed by these local verification commands.
