# Feedback

On wide screens the composer opens beside the feedback button without blocking the page. Clicking elsewhere dismisses an empty composer, but keeps a message or screenshot open. Escape and Close discard the draft. Smaller screens use a bottom sheet.

The main entry exports `provideFeedback`, `PuiFeedbackController`, the UI parts and the sink factories. The app decides when to enable feedback, which fields to add and where a report goes. No server or account is required.

```ts
import { clipboardMarkdown, downloadFeedback, provideFeedback } from '@nexplore/practices-ui-tailwind';
import { provideFeedbackScreenshot } from '@nexplore/practices-ui-tailwind/feedback-screenshot';

const providers = [
    provideFeedback({ enabled: environment.feedback, sinks: [clipboardMarkdown(), downloadFeedback()] }),
    provideFeedbackScreenshot(),
];
```

`enabled` is required. False registers no controller, UI, listeners or tools. No shortcut is installed unless `shortcut` is supplied. Register the provider at the application root. By default, the floating trigger mounts after the first browser render and the application destroys it on teardown. For a custom shell, set `host: 'custom'` and render one `pui-feedback` when enabled.

```html
<pui-feedback>
    <ng-template puiFeedbackPart="trigger"><button puiFeedbackTrigger>Report a problem</button></ng-template>
    <ng-template puiFeedbackPart="fields" let-flow>
        <button type="button" (click)="flow.draft.update(addPageDetails)">Add page details</button>
    </ng-template>
</pui-feedback>
```

Other template slots: `picker`, `composer`, `context`, `screenshot`, `review`, `actions`, `result`. Each receives the controller as `$implicit`. Compose `pui-feedback-picker`, `pui-feedback-context`, `pui-feedback-screenshot`, `puiFeedbackPick`, `puiFeedbackContextToggle` and `puiFeedbackSubmit`. The Signal Forms model is `flow.form`; `flow.draft` holds message and application fields. Review collects a snapshot; submit uses that snapshot, not subsequent edits. A custom screenshot editor must apply its masks before calling `review()`.

| Contract                        | Purpose                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PuiFeedbackReport`             | ID, creation time, message, app fields, consented context, Blob attachments and user or agent origin                                                                                                                                       |
| `PuiFeedbackContextSource`      | ID, label key, sensitivity, initial consent, synchronous preview and collection on review                                                                                                                                                  |
| `PuiFeedbackSink`               | ID, label key, optional preparation and preview, and `submit(report, context)` returning sent, handoff, copied or failed                                                                                                                   |
| `PuiFeedbackScreenshotProvider` | `capture(elementOrRect?)` returns a Blob or null. Set `previewOnPick: true` only for local renderers like the DOM provider. Picking shows a preview without granting consent to include it. Optional `close()` releases session resources. |
| `PuiFeedbackRedactor`           | Text in, redacted text out. Supply a chain through `PUI_FEEDBACK_REDACTORS`, e.g. `[...feedbackRedactors(false), customRedactor]` to omit email masking.                                                                                   |

The default sheet prepares an inline preview as the note changes. Expand Page details to change consent or read the exact report. The destination action is the only confirmation. A successful handoff returns focus to the original trigger. Custom sinks must keep `prepare` local and side-effect free.

## Privacy

Route without query or fragment, viewport and `PUI_FEEDBACK_VERSION` (when supplied) start selected. Override the route source with `feedbackRoute(['page'])` to allow specific keys. Element, screenshot, failed HTTP requests, console and app logs start off. Source previews and reports mask bearer credentials, JWTs, query values and email addresses. Never log secrets: text filters cannot recognize all private data. Enabled buffers are in memory only, limited to 200 entries and 20,000 bytes each. Register `feedbackConsole()` and `/feedback-logging`’s `feedbackLogging()` in `sources` only if needed. The latter requires `@nexplore/practices-ng-logging`. Add `feedbackHttpInterceptor` via `withInterceptors` for failed requests; it keeps method, path, status and duration, never bodies or headers.

Install `modern-screenshot` for the optional DOM provider. It omits controls and `puiFeedbackRedact` subtrees before rendering; layout can shift and remote assets may be absent. For a different renderer bind `PUI_FEEDBACK_SCREENSHOT`. Bind `PUI_FEEDBACK_FALLBACK` to `displayMediaFeedback` with `useFactory` to offer tab sharing on a separate user gesture after failure. It needs browser region capture and stops on close. Both providers limit the longest side to 1600 pixels. Check the pixels: text redaction cannot clean images. Drag to cover details, or use Enter to cover the selected crop and arrows to adjust it. Only include a screenshot after checking the preview.

| Destination                               | Behavior and limits                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `githubIssueUrl({ owner, repo, labels })` | Opens a draft, never posts. Default 7000 encoded characters, maximum 8191. Drops console, network, then other context, never the message. Oversized messages require another destination. Paste the clipboard image, or full text if shortened without an image. Labels require triage rights. URLs may enter browser history. |
| `clipboardMarkdown()`                     | Text only; requires clipboard access.                                                                                                                                                                                                                                                                                          |
| `downloadFeedback()`                      | One local JSON file including data URLs for attachments.                                                                                                                                                                                                                                                                       |
| `mailtoFeedback(address)`                 | Last resort. At most 2000 characters, no files.                                                                                                                                                                                                                                                                                |

`puiFeedbackToMarkdown` is optional. No token-based GitHub sink: scripts on the page can read a user-supplied token and the device-flow endpoint does not provide browser CORS access.

## WebMCP

Opt in with `provideFeedbackWebMcp(enabledSignal)`. Secure contexts only; feature detection checks `document.modelContext`, then `navigator.modelContext`. `registerTool(tool, {signal})` unregisters on abort. Permissions Policy must allow `tools`. Treat tool inputs and outputs as untrusted. `feedback_get_context` returns only reviewed, redacted context; `feedback_draft` opens a visible agent draft. `feedback_submit` waits for a person to confirm or cancel and never invokes a sink itself.
