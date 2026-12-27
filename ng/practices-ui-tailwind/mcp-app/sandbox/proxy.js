// Serve these static files alone on a cookieless origin with a frame-ancestors header for the host.
const host = new URL(document.referrer).origin;
if (window.parent === window || host === location.origin || !/^https?:\/\//.test(host)) {
    throw new Error('The sandbox requires a separate host origin.');
}

const view = document.querySelector('iframe');
const channel = 'ui/notifications/sandbox-';
let loaded = false;

// This proxy only accepts assets from the host, and only for resources that explicitly request that origin.
// The response header provides the outer bounds. A policy before any view markup narrows them per resource.
function policy(csp) {
    const includesHost = (list) => Array.isArray(list) && list.includes(host);
    const assets = includesHost(csp?.resourceDomains) ? ' ' + host : '';
    const base = includesHost(csp?.baseUriDomains) ? host : "'none'";
    const rules = [
        "default-src 'none'",
        "frame-src 'none'",
        "connect-src 'none'",
        "form-action 'none'",
        "object-src 'none'",
        "img-src 'none'",
        'base-uri ' + base,
        "script-src 'unsafe-inline'" + assets,
        "style-src 'unsafe-inline'" + assets,
    ];
    return '<!doctype html><meta http-equiv="Content-Security-Policy" content="' + rules.join('; ') + '">';
}

window.addEventListener('message', ({ source, origin, data }) => {
    if (!data || data.jsonrpc !== '2.0') return;
    const reserved = typeof data.method === 'string' && data.method.startsWith(channel);
    if (source === parent && origin === host) {
        if (data.method === channel + 'resource-ready') {
            if (loaded || typeof data.params?.html !== 'string') return;
            loaded = true;
            view.srcdoc = policy(data.params.csp) + data.params.html;
        } else if (loaded && !reserved) {
            // The inner frame has a unique opaque origin and cannot access the proxy DOM or sibling views.
            view.contentWindow.postMessage(data, '*');
        }
    } else if (loaded && !reserved && source === view.contentWindow && origin === 'null') {
        parent.postMessage(data, host);
    }
});
parent.postMessage({ jsonrpc: '2.0', method: channel + 'proxy-ready', params: {} }, host);
