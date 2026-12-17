# OSS scanner setup

Configuration for the [Anthropic OSS scanner](https://github.com/anthropics/oss-scanner), which builds this repository
in an isolated VM and then audits it for security issues without network access.

- `Dockerfile`: builds the Angular libraries and restores every dependency while the network is still available.
- `practices-test-ng`: offline test runner, installed on the image's `PATH`.
- `threat_model.md`: scope, trust boundaries and severity guidance that the scanner reads before it starts.

## Enrollment

Enrollment is a pull request to `anthropics/oss-scanner` that adds `projects/nexplore-practices/project.yaml`:

```yaml
repo: https://github.com/nexplore/nexplore-practices#main
primary_contact: security@nexplore.ch
homepage: https://www.nexplore.ch
dockerfile: .oss-scanner/Dockerfile
threat_model: .oss-scanner/threat_model.md
```

Check it in the oss-scanner checkout with `tools/validate.py`. On Linux, `tools/check nexplore-practices` builds the
image the way the scanner does and opens a shell with no network.

## Testing the image locally

```bash
docker build -f .oss-scanner/Dockerfile -t practices-oss-scan .
docker run --rm --network none practices-oss-scan practices-test-ng
```

The root `.dockerignore` keeps local `node_modules`, `dist` and Nx caches out of the build context.
The image build fails if the baseline unit tests fail. On Windows, build from a clone made with
`git clone --config core.autocrlf=false ...`: with CRLF checkouts, tests that compare against stored text fail on
Linux.
