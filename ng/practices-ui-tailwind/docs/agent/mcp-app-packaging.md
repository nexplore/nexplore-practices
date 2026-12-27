# Angular views in basic-host

## Inventory tool views

The separate Angular app rendered both inventory tools inside the inner frame of the ext-apps 2.1.0 basic-host example. Use hosted chunks by default to load only the requested view. The single file embeds both views and the bridge.

| Package     |     Bytes | Gzip bytes | External assets |
| ----------- | --------: | ---------: | --------------: |
| Hosted      | 1,120,589 |    291,268 |               6 |
| Single HTML | 1,127,965 |    288,544 |               0 |

These are build sizes for the complete reachable HTML, module and stylesheet graph. Gzip is summed per file. The numbers exclude the guide, server, proxy and protocol messages. The hosted app has an absolute base of `http://localhost:3001/mcp-assets/`. It advertises that origin in both `resourceDomains` and `baseUriDomains`. Only the six reachable assets are served. The embedded package has no external asset or base URI.

[Run the local example](../../../samples-tailwind/README.md) and connect basic-host to both endpoints. The browser checks covered these paths.

- Both lists showed 24 products. Filtering to Ink left one product. A hosted tool input of `{"query":"book"}` filled the Signal Form and returned Notebook and Sketchbook. Switching the host from light to dark updated the embedded theme.
- In hosted review, opening Notebook showed the Draft to Published diff. Excluding it and approving the selection produced 22 successes and one failure. Retrying Pencil completed all 23 selected rows, with Notebook marked as skipped.
- In single-file review, approving all produced 23 successes and one failure. Retrying Pencil completed all 24. A new request still reads draft fixtures.

## Embedded chat host

[Agent chat](./chat.md) exercises the same packages with a separate sandbox proxy. Its host confirms the exact IDs before invoking the app-only tool. Declining keeps the selection and earlier results available. Both package modes completed a selection with one skipped row and a one-row retry.

## Original packaging probe

Use hosted chunks first for the local demo. Both modes rendered the tool result in the inner sandbox. Hosted keeps the lazy view separate and works with the normal application builder output. The single file is smaller for this probe but requires an extra bundling pass and eager imports.

| Build       | Gzip bytes | Call to visible result, two local runs | External assets |
| ----------- | ---------: | -------------------------------------- | --------------: |
| Hosted      |    184,228 | 191 ms, 133 ms                         |               5 |
| Single file |    163,391 | 175 ms, 144 ms                         |               0 |

These are local Chromium observations, not a benchmark. Sizes sum the individually gzipped HTML, scripts and styles. Both views applied the 16 px output padding. Other hosts have not been checked.

## Repeat the probe

From the Angular workspace, with its dependencies installed:

```sh
npm install --prefix samples-tailwind/mcp/spike --no-package-lock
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
