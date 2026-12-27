# Tailwind example app

## Run the guide and MCP app locally

With the workspace dependencies installed, run one command from the Angular workspace (`ng`).

```sh
npm run start:agent
```

It checks the tool manifest, generates the source registry, builds the production guide and both MCP app packages in sequence, then starts the local servers. Stop them with Ctrl+C. Use the literal `localhost` hostname.

| URL                                                    | Purpose                                                                                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Agent actions](http://localhost:3001/agent-actions)   | Shared actions, keyboard shortcuts, optional WebMCP, activity and approval                                                           |
| [MCP app preview](http://localhost:3001/mcp-app)       | The same two view components with an in-page fixture bridge                                                                          |
| `http://localhost:3001/mcp`                            | Stateless Streamable HTTP with hosted views and lazy chunks                                                                          |
| `http://localhost:3001/mcp-single`                     | The same tools with a single-file HTML resource                                                                                      |
| `http://localhost:3001/mcp-assets/`                    | Hosted styles and module assets                                                                                                      |
| `http://localhost:3002/sandbox.html`                   | Isolated sandbox proxy for the example host                                                                                          |
| [Coding registry](http://localhost:3001/registry.json) | Copyable Angular sources, [component metadata](http://localhost:3001/components.json) and [llms.txt](http://localhost:3001/llms.txt) |

In Agent actions, leave the filter empty and press G then I outside the field. Press G then P to review publication, or find the actions with Ctrl/⌘+K. Open a row to read its diff. Approve all 24 rows to see Pencil fail once in the batch. Retry that row, then choose Done. Reopening the list shows the original draft products. The server creates a fresh in-memory copy for every request. It makes no outbound data calls and stores no changes.

WebMCP starts disabled. On a browser that exposes `document.modelContext`, enable it on the actions page. The registered tools go away when disabled or when leaving the page.

## Connect a host

Use an MCP Apps host with Streamable HTTP and point it at `http://localhost:3001/mcp`. For the reference [basic-host](https://github.com/modelcontextprotocol/ext-apps/tree/v2.1.0/examples/basic-host), start the host using its own build instructions. Set its `SERVERS` environment variable to `["http://localhost:3001/mcp","http://localhost:3001/mcp-single"]` before starting it. Open [basic-host](http://localhost:8080), choose Inventory hosted or Inventory single, then call `inventory_list` or `inventory_publish` with `{}` or a filter such as `{"query":"book"}`. Check the inner app view. Only that view should call `inventory_publish.commit` after a human selects rows.

The host normally runs on port 8080 with its own sandbox on 8081. Set `PUI_BASIC_HOST_PORT` on the local command and `HOST_PORT` on basic-host to the same alternate port when needed. The local server checks Host and Origin, limits request sizes and only allows the configured host and sandbox origins on their respective endpoints. The optional GET stream returns 405 because the handler is stateless. The example sandbox on 3002 serves only its proxy files.

For stdio, point the host at `node samples-tailwind/mcp/stdio.mjs` from the Angular workspace after packaging. Add `--single` for an embedded view. The hosted version needs the asset server running. The npm equivalent is `npm run --silent agent:stdio`.

## Check changes

After editing a tool, run `npm run gen:agent` and commit its generated outputs. Use `npm run gen:registry` for the distribution catalog. Both generators accept `-- --check`. Build only the MCP app with `npx nx run samples-tailwind:mcp-app` or build both packages with `npx nx run samples-tailwind:mcp-app-single`. After packaging and generating the catalog, stop the local command and run `npm run test:agent` to exercise HTTP, stdio, packaging, registration and source consistency on the same ports.

See [actions and tool views](../practices-ui-tailwind/docs/agent/actions.md) and [packaging measurements](../practices-ui-tailwind/docs/agent/mcp-app-packaging.md).
