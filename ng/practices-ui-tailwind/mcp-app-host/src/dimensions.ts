// A finished view may be just one line. Allow it to give the conversation its space back.
const minHeight = 48;
const maxHeight = 720;

/** Only the host can enlarge a view. A sandbox may ask to return to the transcript
 * when doing so won't conceal a pending decision. */
export function requestedDisplayMode(requested: string, expanded: boolean, blocked: boolean) {
    return expanded && (requested !== 'inline' || blocked) ? 'fullscreen' : 'inline';
}

export function viewHeight(height: number) {
    return Math.max(minHeight, Math.min(maxHeight, Math.ceil(height)));
}

/** A view may grow up to its CSS limit, independently of the last height it reported. */
export function availableHeight(frame: HTMLIFrameElement) {
    const limit = getComputedStyle(frame).maxHeight;
    const pixels = limit.endsWith('px') ? Number.parseFloat(limit) : Number.NaN;
    return Number.isFinite(pixels) ? viewHeight(Math.floor(pixels)) : maxHeight;
}
