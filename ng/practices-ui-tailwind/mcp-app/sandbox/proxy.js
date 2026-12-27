// Serve this file and sandbox.html alone on a dedicated, cookieless origin.
// Enforce a frame-ancestors policy for the allowed host in the response headers.
const host = new URL(document.referrer).origin;
if (window.parent === window || host === location.origin || !/^https?:\/\//.test(host)) {
    throw new Error('The sandbox requires a separate host origin.');
}
const view = document.querySelector('iframe');
let loaded = false;
window.addEventListener('message', ({ source, origin, data }) => {
    if (!data || data.jsonrpc !== '2.0') return;
    if (source === parent && origin === host) {
        if (data.method === 'ui/notifications/sandbox-resource-ready') {
            if (loaded || typeof data.params?.html !== 'string') return;
            loaded = true;
            view.srcdoc = data.params.html;
        } else if (loaded) view.contentWindow.postMessage(data, location.origin);
    } else if (loaded && source === view.contentWindow && origin === location.origin) {
        parent.postMessage(data, host);
    }
});
parent.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/sandbox-proxy-ready', params: {} }, host);
