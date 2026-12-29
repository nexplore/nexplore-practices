# Tailwind example app

## Run the guide and MCP app locally

With the workspace dependencies installed, run one command from the Angular workspace (`ng`).

```sh
npm run start:agent
```

It checks the tool manifest, generates the source registry, builds the production guide and both MCP app packages in sequence, then starts the local servers. Stop them with Ctrl+C. Use the literal `localhost` hostname.

| URL                                                    | Purpose                                                                                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Agent chat](http://localhost:3001/agent-chat)         | Search and compare live examples, inspect library code and save a selection                                                          |
| [Agent actions](http://localhost:3001/agent-actions)   | Shared actions, keyboard shortcuts, optional WebMCP, activity and approval                                                           |
| [MCP app preview](http://localhost:3001/mcp-app)       | Component reference and the two separate inventory examples with an in-page bridge                                                   |
| `http://localhost:3001/mcp`                            | Stateless Streamable HTTP with hosted views and lazy chunks                                                                          |
| `http://localhost:3001/mcp-single`                     | The same tools with a single-file HTML resource                                                                                      |
| `http://localhost:3001/mcp-assets/`                    | Hosted styles and module assets                                                                                                      |
| `http://localhost:3002/sandbox.html`                   | Isolated sandbox proxy for the example host                                                                                          |
| [Coding registry](http://localhost:3001/registry.json) | Copyable Angular sources, [component metadata](http://localhost:3001/components.json) and [llms.txt](http://localhost:3001/llms.txt) |

In Agent actions, type a product name and press Enter to list matches. Editing the filter clears the previous result. If nothing matches, **Show all products** clears the filter and lists the inventory. The **Shortcuts** menu lists both actions. To try keyboard shortcuts, leave the filter empty and press G then I outside the field. Press G then P to review publication, or find the actions with Ctrl/⌘+K. Open a row to read its diff. Approve all 24 rows to see Pencil fail once in the batch. Retry that row, then choose Done. Reopening the list shows the original draft products. The server creates a fresh in-memory copy for every request. It makes no outbound data calls and stores no changes.

WebMCP starts disabled. On a browser that exposes `document.modelContext`, open **Browser assistant** on the actions page and choose **Allow browser access**. The registered tools go away when disabled or when leaving the page.

## Try the chat

Open [Agent chat](http://localhost:3001/agent-chat) or [the single-file build](http://localhost:3001/agent-chat?package=single). Both use the isolated proxy on port 3002. **Guide search** runs the tools directly, with no model download. It reads the same catalog, Angular declarations, examples and package metadata as the guide. The inventory tutorial on the actions page has no tools in chat.

1. Choose **Compare controls**. Compare Select and Combobox, then try **API**, **Code** and **Styles**. **Expand tool view** keeps the current tab while you inspect a longer example. Open Combobox to try it on the page.
2. Choose **Explain this page** or ask “What inputs does this component have?” while reading a guide entry. Try “How do I use puiButton?” or “Button CSS tokens” for a specific reference. Ask “How do I set up this library?” for commands and package requirements.
3. Ask “Open Signal Forms”. Check the target and choose **Open example**. You can also open a result yourself from its card. Chat only opens known guide pages.
4. Ask “Save form controls”. Clear the selection, select two examples and approve the selection. Choose **Done**, then **View Saved**. The same bookmarks appear in the guide, marked as added by chat. They last until reload.
5. Ask “Dark mode”. Cancel to leave the app unchanged or choose **Switch mode**. The change applies across the app. You can change it back in **Appearance**.

Use **Quick actions** beside the composer for shortcuts. Editing a question or choosing **Ask again** keeps its tool restrictions. Compare versions with the arrows. **Copy message** copies the text only. The page tool reads guide metadata, appearance and bookmark names. It never sends form values, notes or page markup to the model.

### Use a browser model

[Open the on-device model](http://localhost:3001/agent-chat?model=lfm) in a fresh tab. Review the [LFM Open License v1.0](https://huggingface.co/LiquidAI/LFM2.5-350M-ONNX/blob/d11593fd9eb408e322667926656598896c2d5ff9/LICENSE) and choose **Download model** to load about 260 MB at runtime. LFM2.5-350M requires WebGPU with shader-f16. The link only preselects the model. Chrome AI uses native tools where available and otherwise offers plain text on supported browsers.

Try “Compare Select vs Combobox”. The model chooses its own tools and may make mistakes. Check the component reference for exact inputs, templates and commands. If a reply says **Guide wasn’t checked**, choose **Switch to Guide search** to look up your question directly. Use the model picker to switch or unload a model. Each earlier reply keeps its original model label.

The normal sample build includes the generated guide reference. Without the local MCP server, the first lookup loads the index from the app's own assets and displays the same API, styles and code in the page. The MCP host runs the lookup on the server and displays it inside the sandbox. Bookmarks, navigation and color mode always belong to the open app.

### Continue while browsing

Open **Chat** in the guide or portal. You can type in the main page, navigate or scroll while the conversation stays open.

- **Float chat** keeps the page at its current width. Use the left or right arrow in the chat header to uncover a control.
- **Pin to side** makes room for chat beside the page. Drag the divider or focus it and press the arrow keys. Enter or a double-click resets the width. **Float chat** unpins it.
- **Full page** gives the conversation more room without closing the page you were using. Choose **Back to page**, press Escape or use the browser’s Back button to return to your form, filters and scroll position. On phones, **Chat** opens this view directly.
- Escape inside a flyout minimizes it. In a pinned sidebar, Escape returns focus to the page. Use the minus button to minimize either layout.

Start a note on the Signal Forms page and draft a question in chat. Switch layouts and return to the form. Both drafts stay in place. Start a bookmark review, change the selection and minimize chat. Reopening it restores the same review.

Chat stores its pin, minimized state and preferred width on this device. Appearance preferences are separate. A reload restores a pinned sidebar with a new conversation. With browser storage disabled your layout lasts until reload.

Minimizing leaves the current turn running. Choose **Stop** to cancel it. The first open selects the hosted or single-file package for this tab's conversation. Choose **Quick actions** and **New chat** to clear the conversation, versions and reviews while keeping saved examples, the model and the unsent draft. Reload to switch packages. No transcript is saved to browser storage.

The [chat guide](../practices-ui-tailwind/docs/agent/chat.md) covers adapters, the local endpoint and host permissions. The sandbox has an opaque inner frame. Only the emitted public MCP assets accept its `null` origin.

## Connect a host

Use an MCP Apps host with Streamable HTTP and point it at `http://localhost:3001/mcp`. For the reference [basic-host](https://github.com/modelcontextprotocol/ext-apps/tree/v2.1.0/examples/basic-host), start the host using its own build instructions. Set its `SERVERS` environment variable to `["http://localhost:3001/mcp","http://localhost:3001/mcp-single"]` before starting it. Open [basic-host](http://localhost:8080), choose Practices UI hosted or Practices UI single and call `search_components` with `{"query":"Select vs Combobox"}`. For the separate publication tutorial call `inventory_list` or `inventory_publish` with `{}` or a filter such as `{"query":"book"}`. Check the inner app view. Only that view should call `inventory_publish.commit` after a human selects rows.

The host normally runs on port 8080 with its own sandbox on 8081. Set `PUI_BASIC_HOST_PORT` on the local command and `HOST_PORT` on basic-host to the same alternate port when needed. The local server checks Host and Origin, limits request sizes and only allows the configured host and sandbox origins on their respective endpoints. The optional GET stream returns 405 because the handler is stateless. The example sandbox on 3002 serves only its proxy files.

For stdio, point the host at `node samples-tailwind/mcp/stdio.mjs` from the Angular workspace after packaging. Add `--single` for an embedded view. The hosted version needs the asset server running. The npm equivalent is `npm run --silent agent:stdio`.

## Check changes

After editing a tool, run `npm run gen:agent` and commit its generated outputs. Use `npm run gen:registry` for the distribution catalog. Both generators accept `-- --check`. Build only the MCP app with `npx nx run samples-tailwind:mcp-app` or build both packages with `npx nx run samples-tailwind:mcp-app-single`. After packaging and generating the catalog, stop the local command and run `npm run test:agent` to exercise HTTP, stdio, packaging, registration and source consistency on the same ports.

See [actions and tool views](../practices-ui-tailwind/docs/agent/actions.md) and [packaging measurements](../practices-ui-tailwind/docs/agent/mcp-app-packaging.md).
