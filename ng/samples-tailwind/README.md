# Tailwind example app

## Run the guide and MCP app locally

With the workspace dependencies installed, run one command from the Angular workspace (`ng`).

```sh
npm run start:agent
```

It checks the tool manifest, generates the source registry, builds the production guide and both MCP app packages in sequence, then starts the local servers. Stop them with Ctrl+C. Use the literal `localhost` hostname.

| URL                                                    | Purpose                                                                                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Agent chat](http://localhost:3001/agent-chat)         | Conversations with the local MCP app, human approval and an in-tab action                                                            |
| [Agent actions](http://localhost:3001/agent-actions)   | Shared actions, keyboard shortcuts, optional WebMCP, activity and approval                                                           |
| [MCP app preview](http://localhost:3001/mcp-app)       | The same two view components with an in-page fixture bridge                                                                          |
| `http://localhost:3001/mcp`                            | Stateless Streamable HTTP with hosted views and lazy chunks                                                                          |
| `http://localhost:3001/mcp-single`                     | The same tools with a single-file HTML resource                                                                                      |
| `http://localhost:3001/mcp-assets/`                    | Hosted styles and module assets                                                                                                      |
| `http://localhost:3002/sandbox.html`                   | Isolated sandbox proxy for the example host                                                                                          |
| [Coding registry](http://localhost:3001/registry.json) | Copyable Angular sources, [component metadata](http://localhost:3001/components.json) and [llms.txt](http://localhost:3001/llms.txt) |

In Agent actions, type a product name and press Enter to list matches. Editing the filter clears the previous result. If nothing matches, **Show all products** clears the filter and lists the inventory. The **Shortcuts** menu lists both actions. To try keyboard shortcuts, leave the filter empty and press G then I outside the field. Press G then P to review publication, or find the actions with Ctrl/⌘+K. Open a row to read its diff. Approve all 24 rows to see Pencil fail once in the batch. Retry that row, then choose Done. Reopening the list shows the original draft products. The server creates a fresh in-memory copy for every request. It makes no outbound data calls and stores no changes.

WebMCP starts disabled. On a browser that exposes `document.modelContext`, open **Browser assistant** on the actions page and choose **Allow browser access**. The registered tools go away when disabled or when leaving the page.

## Try the chat

Use the same `npm run start:agent` command. Open [Agent chat](http://localhost:3001/agent-chat) for hosted chunks or [single-file chat](http://localhost:3001/agent-chat?package=single) for embedded HTML. Both use the isolated proxy on port 3002.

[Open the on-device model](http://localhost:3001/agent-chat?model=lfm) in a fresh tab for a model-generated response. Review the download details, choose **Download model**, then ask how many pencils are in stock. The link preselects the model only when chat first opens. Select the model name to switch or unload it.

Switching models keeps earlier replies labelled with their original model. If the latest reply says **Stock wasn’t checked**, choose **Check stock** beside it and filter the returned table. The same action is available under **Quick actions** (the plus button). The stock search recognizes plural names such as “pencils” as well as fragments such as “penc”. Publication uses the literal name filter.

Each starter and inventory action runs on its own with only the selected tool. Earlier replies stay visible. Editing that question or choosing **Ask again** keeps the same limit. Type a follow-up to use the conversation history and all available tools.

Choose **Scripted demo** to follow these steps without downloading a model.

1. Choose **Check stock**. Type Pencil in the embedded filter to see two products with 59 units in total. Send **Find Ink** to prefill the filter for a new lookup. Select the stock check title to hide or show the results. **Expand tool view** gives the table more room and keeps the same filter when closed.
2. Open **Quick actions** beside the composer. Choose **Review drafts** and then **Choose products**. Open Notebook to compare the values. Clear its checkbox and approve the selection. The host lists the selected products in a separate sheet. Open **Request details** to check the exact request before choosing **Publish selection**. Retry Pencil and confirm that only its ID is sent. The review shows 23 applied rows and one skipped row.
3. Open **Quick actions** and choose **Pin Notebook**. Decline or approve, then check the agent label and **Activity in this tab**. Choose **Edit message** beside a question or **Ask again** below the latest reply to create a new version. Use the arrows to compare versions. **Copy message** copies text without the tool data.
4. For a model-generated reply, open **Scripted demo** in the composer and select a different model. Chrome AI uses native tools where supported and otherwise offers plain text when available. LFM2.5-350M requires WebGPU with shader-f16. Check the [LFM Open License v1.0](https://huggingface.co/LiquidAI/LFM2.5-350M-ONNX/blob/d11593fd9eb408e322667926656598896c2d5ff9/LICENSE) before choosing to download about 260 MB. The browser loads the weights at runtime. Model replies can be wrong. Check the review for actual row status.

### Continue while browsing

Open **Chat** in the guide or portal. You can type in the main page, navigate or scroll while the conversation stays open.

- **Float chat** keeps the page at its current width. Use the left or right arrow in the chat header to uncover a control.
- **Pin to side** makes room for chat beside the page. Drag the divider or focus it and press the arrow keys. Enter or a double-click resets the width. **Float chat** unpins it.
- **Full page** gives the conversation more room without closing the page you were using. Choose **Back to page**, press Escape or use the browser’s Back button to return to your form, filters and scroll position. On phones, **Chat** opens this view directly.
- Escape inside a flyout minimizes it. In a pinned sidebar, Escape returns focus to the page. Use the minus button to minimize either layout.

Try filtering the main inventory to Ink while drafting a message. Switch layouts, then start a publication review and deselect Notebook. Navigate to another page and reopen chat. Your draft and the same review stay available. If you left during a host confirmation, **Resume review** reopens the request for your decision.

The sample saves only the pin, minimized state and preferred width on this device. A reload restores a pinned sidebar with a new conversation. With browser storage disabled your layout lasts until reload.

Minimizing leaves the current turn running. Choose **Stop** to cancel it. The first open selects the hosted or single-file package for this tab's conversation. Choose **Quick actions** and **New chat** to clear the conversation, versions and product pin while keeping the model and unsent draft. Reload to switch packages. No transcript is saved to browser storage.

The [chat guide](../practices-ui-tailwind/docs/agent/chat.md) covers adapters, the local endpoint and host permissions. The sandbox has an opaque inner frame. Only the emitted public MCP assets accept its `null` origin.

## Connect a host

Use an MCP Apps host with Streamable HTTP and point it at `http://localhost:3001/mcp`. For the reference [basic-host](https://github.com/modelcontextprotocol/ext-apps/tree/v2.1.0/examples/basic-host), start the host using its own build instructions. Set its `SERVERS` environment variable to `["http://localhost:3001/mcp","http://localhost:3001/mcp-single"]` before starting it. Open [basic-host](http://localhost:8080), choose Inventory hosted or Inventory single, then call `inventory_list` or `inventory_publish` with `{}` or a filter such as `{"query":"book"}`. Check the inner app view. Only that view should call `inventory_publish.commit` after a human selects rows.

The host normally runs on port 8080 with its own sandbox on 8081. Set `PUI_BASIC_HOST_PORT` on the local command and `HOST_PORT` on basic-host to the same alternate port when needed. The local server checks Host and Origin, limits request sizes and only allows the configured host and sandbox origins on their respective endpoints. The optional GET stream returns 405 because the handler is stateless. The example sandbox on 3002 serves only its proxy files.

For stdio, point the host at `node samples-tailwind/mcp/stdio.mjs` from the Angular workspace after packaging. Add `--single` for an embedded view. The hosted version needs the asset server running. The npm equivalent is `npm run --silent agent:stdio`.

## Check changes

After editing a tool, run `npm run gen:agent` and commit its generated outputs. Use `npm run gen:registry` for the distribution catalog. Both generators accept `-- --check`. Build only the MCP app with `npx nx run samples-tailwind:mcp-app` or build both packages with `npx nx run samples-tailwind:mcp-app-single`. After packaging and generating the catalog, stop the local command and run `npm run test:agent` to exercise HTTP, stdio, packaging, registration and source consistency on the same ports.

See [actions and tool views](../practices-ui-tailwind/docs/agent/actions.md) and [packaging measurements](../practices-ui-tailwind/docs/agent/mcp-app-packaging.md).
