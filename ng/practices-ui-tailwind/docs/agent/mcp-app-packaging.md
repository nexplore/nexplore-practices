# Angular views in basic-host

Use hosted chunks first for the local demo. Both modes rendered the tool result in the inner sandbox. Hosted keeps the lazy view separate and works with the normal application builder output. The single file is smaller for this probe but requires an extra bundling pass and eager imports.

| Build       | Gzip bytes | Call to visible result, two local runs | External assets |
| ----------- | ---------: | -------------------------------------- | --------------: |
| Hosted      |    184,228 | 191 ms, 133 ms                         |               5 |
| Single file |    163,391 | 175 ms, 144 ms                         |               0 |

These are local Chromium observations, not a benchmark. Sizes sum the individually gzipped HTML, scripts and styles. Both views applied the 16 px output padding. Other hosts have not been checked.

## Repeat the probe

Run these commands in the Angular workspace. The private example is an npm workspace, so the root lockfile covers its development dependencies.

```sh
npm ci
npx nx run samples-tailwind:mcp-spike:hosted
npx nx run samples-tailwind:mcp-spike:single
node samples-tailwind/mcp/spike/serve.mjs
```

Run the ext-apps 2.1.0 basic-host example with its default server `http://localhost:3001/mcp`. Open `http://localhost:8080`, select each tool and call it. The inner frame must show `hosted ready` or `single ready`, not just a text result in the host. Inspect network requests for the hosted CSS and four modules. The stateless endpoint accepts POST and preflight; the optional GET stream returns 405. If the sandbox returns 404, check that basic-host runs outside a hidden directory: Express can skip dot-prefixed path segments when sending an absolute file path.

## Origin boundary

The host and sandbox use different ports. The server checks the Host header (`localhost:3001`) and, when present, the request origin. The endpoint allows `http://localhost:8080`; assets return `Access-Control-Allow-Origin: http://localhost:8081` for the sandbox, not the host. JavaScript uses `text/javascript` and CSS uses `text/css`.

For hosted HTML the base is `http://localhost:3001/assets/`. The resource content declares `_meta.ui.csp` as follows:

```json
{
    "resourceDomains": ["http://localhost:3001"],
    "baseUriDomains": ["http://localhost:3001"]
}
```

This extends the sandbox's script and style sources and permits the absolute base URI. No additional connection domains are needed. The single file has no base tag or external imports and uses an empty CSP extension. Neither build registers browser tools through the SDK.

## Angular registry probe

In a minimal Angular workspace with `components.json` and a TypeScript path alias, `shadcn@4.24.1 add ./item.json --yes` installed a local `registry:block` containing one `registry:file` at `~/src/app/pui/probe/probe.ts`. The result matched the original Angular signal source byte for byte. Use root-relative targets for the catalog. Remote registries and dependency installation were not part of this check.
