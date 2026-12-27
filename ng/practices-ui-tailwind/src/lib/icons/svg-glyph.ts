import type { PuiSpriteIconDefinition, PuiSvgIconDefinition } from './icon-registry';

const namespace = 'http://www.w3.org/2000/svg';
const shapes = new Set([
    'svg',
    'g',
    'path',
    'rect',
    'circle',
    'ellipse',
    'line',
    'polyline',
    'polygon',
    'animateTransform',
    'animate',
]);
const attributes = new Set([
    'viewBox',
    'preserveAspectRatio',
    'width',
    'height',
    'transform',
    'd',
    'points',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'x',
    'y',
    'x1',
    'x2',
    'y1',
    'y2',
    'fill',
    'fill-opacity',
    'fill-rule',
    'stroke',
    'stroke-width',
    'stroke-opacity',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-miterlimit',
    'stroke-dasharray',
    'stroke-dashoffset',
    'clip-rule',
    'opacity',
    'vector-effect',
    'class',
    'attributeName',
    'type',
    'begin',
    'values',
    'keyTimes',
    'dur',
    'repeatCount',
]);

/** Rebuild geometry only. No node from the parsed document enters the page. */
function shape(doc: Document, source: Element, depth = 0): SVGElement | undefined {
    const name = source.tagName;
    if (depth > 24 || !shapes.has(name) || (source.namespaceURI && source.namespaceURI !== namespace)) return;
    if (name === 'animate' && source.getAttribute('attributeName') !== 'fill-opacity') return;
    if (name === 'animateTransform' && source.getAttribute('attributeName') !== 'transform') return;
    const element = doc.createElementNS(namespace, name);
    for (const { name: key, value } of Array.from(source.attributes)) {
        if (key === 'xmlns' || key === 'aria-hidden' || key === 'focusable' || key === 'role') continue;
        if (!attributes.has(key)) return;
        if (
            (key === 'fill' || key === 'stroke') &&
            !/^(?:[a-z]+|#[\da-f]+|(?:rgb|hsl)a?\([\d.,% /+-]+\))$/i.test(value)
        )
            return;
        element.setAttribute(key, value);
    }
    for (const node of Array.from(source.children)) {
        if (node.tagName === 'title' || node.tagName === 'desc') continue;
        const child = shape(doc, node, depth + 1);
        if (!child) return;
        element.append(child);
    }
    return element;
}

export function svgGlyph(doc: Document, def: PuiSvgIconDefinition | PuiSpriteIconDefinition) {
    if (def.kind === 'sprite') {
        const href = def.href.trim();
        if (!/^(?:#|\/(?![/\\])|https?:\/\/)/i.test(href) || /[\s\\]/.test(href)) return;
        const svg = doc.createElementNS(namespace, 'svg');
        svg.setAttribute('viewBox', def.viewBox?.trim() || '0 0 24 24');
        const use = doc.createElementNS(namespace, 'use');
        use.setAttribute('href', href);
        svg.append(use);
        return svg;
    }
    const xml = def.svg.trim();
    if (!/^<svg[\s>]/.test(xml) || /<!DOCTYPE/i.test(xml)) return;
    const root = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
    return root.tagName === 'svg' ? shape(doc, root) : undefined;
}
