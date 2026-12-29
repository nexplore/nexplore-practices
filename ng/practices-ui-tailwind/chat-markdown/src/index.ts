import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { puiChatLink, PuiChatStatus } from '@nexplore/practices-ui-tailwind';
import * as md from 'streaming-markdown';

// Tokens select a fixed element. Markup, attribute names and executable URLs never come from the response.
const tags: Partial<Record<md.Token, keyof HTMLElementTagNameMap>> = {
    [md.PARAGRAPH]: 'p',
    [md.HEADING_1]: 'h1',
    [md.HEADING_2]: 'h2',
    [md.HEADING_3]: 'h3',
    [md.HEADING_4]: 'h4',
    [md.HEADING_5]: 'h5',
    [md.HEADING_6]: 'h6',
    [md.CODE_INLINE]: 'code',
    [md.CODE_BLOCK]: 'pre',
    [md.CODE_FENCE]: 'pre',
    [md.ITALIC_AST]: 'em',
    [md.ITALIC_UND]: 'em',
    [md.STRONG_AST]: 'strong',
    [md.STRONG_UND]: 'strong',
    [md.STRIKE]: 's',
    [md.LINK]: 'a',
    [md.RAW_URL]: 'a',
    [md.IMAGE]: 'span',
    [md.CHECKBOX]: 'input',
    [md.BLOCKQUOTE]: 'blockquote',
    [md.LINE_BREAK]: 'br',
    [md.RULE]: 'hr',
    [md.LIST_UNORDERED]: 'ul',
    [md.LIST_ORDERED]: 'ol',
    [md.LIST_ITEM]: 'li',
    [md.TABLE]: 'table',
    [md.TABLE_ROW]: 'tr',
    [md.TABLE_CELL]: 'td',
    [md.EQUATION_INLINE]: 'code',
    [md.EQUATION_BLOCK]: 'pre',
};

const literalTokens = new Set<number>([
    md.CODE_INLINE,
    md.CODE_BLOCK,
    md.CODE_FENCE,
    md.EQUATION_INLINE,
    md.EQUATION_BLOCK,
    md.RAW_URL,
    md.IMAGE,
]);

/** One instance per text part. Append deltas without replacing settled DOM or an existing text selection. */
export class PuiChatMarkdownRenderer {
    private readonly parser: md.Parser;
    private complete = false;
    private trailingUnderscores = '';

    constructor(root: HTMLElement) {
        const doc = root.ownerDocument;
        const stack = [root];
        const current = () => stack[stack.length - 1];
        const renderer: md.Renderer<undefined> = {
            data: undefined,
            add_token: (_, token) => {
                const parent = current();
                // The parser recognizes HTML line breaks. Preserve these as literal text too.
                if (token === md.LINE_BREAK && this.parser.pending.startsWith('<br')) {
                    parent.append(doc.createTextNode(this.parser.pending + '>'));
                    stack.push(parent);
                    return;
                }
                const header = token === md.TABLE_CELL && parent.parentElement?.firstElementChild === parent;
                const node = doc.createElement(header ? 'th' : (tags[token] ?? 'span'));
                parent.append(node);
                if (token === md.CHECKBOX) {
                    node.setAttribute('type', 'checkbox');
                    node.setAttribute('disabled', '');
                }
                if (token === md.IMAGE) node.dataset['part'] = 'image-description';
                if (node.localName === 'pre') {
                    const code = doc.createElement('code');
                    node.append(code);
                    stack.push(code);
                } else stack.push(node);
            },
            end_token: () => {
                if (stack.length > 1) stack.pop();
            },
            add_text: (_, text) => {
                const node = current();
                if (node.lastChild?.nodeType === 3) (node.lastChild as Text).appendData(text);
                else node.append(doc.createTextNode(text));
            },
            set_attr: (_, attr, value) => {
                const node = current();
                if (attr === md.HREF && node.localName === 'a') {
                    const url = puiChatLink(value);
                    if (!url) return;
                    node.setAttribute('href', url);
                    node.setAttribute('target', '_blank');
                    node.setAttribute('rel', 'noopener noreferrer');
                }
                if (attr === md.START && node.localName === 'ol' && /^\d{1,9}$/.test(value))
                    node.setAttribute('start', value);
                if (attr === md.CHECKED && node.localName === 'input') node.setAttribute('checked', '');
                if (attr === md.LANG && node.localName === 'code' && /^[\w+-]{1,32}$/.test(value))
                    node.dataset['language'] = value;
            },
        };
        this.parser = md.parser(renderer);
    }

    write(chunk: string) {
        if (this.complete) throw new Error('This Markdown part has already ended');
        // The streaming parser otherwise starts emphasis in the middle of identifiers.
        // Only escape separators between word characters, even across a chunk boundary.
        const text = this.trailingUnderscores + chunk;
        this.trailingUnderscores = '';
        let start = 0;
        for (const match of text.matchAll(/_+/gu)) {
            const after = match.index + match[0].length;
            if (after < text.length && !/^[\p{L}\p{N}]/u.test(text.slice(after))) continue;
            md.parser_write(this.parser, text.slice(start, match.index));
            start = match.index;
            if (!/^[\p{L}\p{N}]$/u.test(this.parser.pending) || literalTokens.has(this.parser.token)) continue;
            if (after === text.length) this.trailingUnderscores = match[0];
            else md.parser_write(this.parser, '\\_'.repeat(match[0].length));
            start = after;
        }
        md.parser_write(this.parser, text.slice(start));
    }
    end() {
        if (this.complete) return;
        if (this.trailingUnderscores) md.parser_write(this.parser, this.trailingUnderscores);
        md.parser_end(this.parser);
        this.complete = true;
    }
}

@Component({
    selector: 'pui-chat-markdown',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-markdown' },
    template: '',
})
export class PuiChatMarkdownComponent {
    readonly text = input.required<string>();
    readonly status = input<PuiChatStatus>('idle');
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    constructor() {
        let previous = '';
        let writer: PuiChatMarkdownRenderer | undefined;
        afterRenderEffect(() => {
            const text = this.text();
            const streaming = this.status() === 'streaming';
            if (!writer && previous === text) return;
            if (!writer || !text.startsWith(previous)) {
                this.host.replaceChildren();
                writer = new PuiChatMarkdownRenderer(this.host);
                previous = '';
            }
            writer.write(text.slice(previous.length));
            previous = text;
            if (!streaming) {
                writer.end();
                writer = undefined;
            }
        });
    }
}
