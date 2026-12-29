import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

import { PuiChatMarkdownComponent, PuiChatMarkdownRenderer } from './index';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('preserves committed nodes across chunks and replaces a changed branch', async () => {
    const fixture = TestBed.createComponent(PuiChatMarkdownComponent);
    fixture.componentRef.setInput('text', '**Hello** world');
    fixture.componentRef.setInput('status', 'streaming');
    await fixture.whenStable();
    const bold = fixture.nativeElement.querySelector('strong');
    expect(bold.textContent).toBe('Hello');
    fixture.componentRef.setInput('text', '**Hello** world!');
    fixture.componentRef.setInput('status', 'idle');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('strong')).toBe(bold);
    expect(fixture.nativeElement.textContent).toContain('world!');
    fixture.componentRef.setInput('text', 'New reply');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('New reply');
});

it('keeps identifiers readable without changing emphasis, literal code or link destinations', () => {
    const source =
        'Run inventory_publish on état__2. _Review_ the **result**.\n\n' +
        '`item_id` [Link](https://example.org/item_id)\n\n```ts\nconst item_id = 1;\n```\n\n_Last_';
    for (const chunks of [[source], Array.from(source)]) {
        const root = document.createElement('div');
        const renderer = new PuiChatMarkdownRenderer(root);
        for (const chunk of chunks) renderer.write(chunk);
        renderer.end();
        expect(root.querySelector('p')?.textContent).toBe('Run inventory_publish on état__2. Review the result.');
        expect(Array.from(root.querySelectorAll('em'), (node) => node.textContent)).toEqual(['Review', 'Last']);
        expect(root.querySelector('strong')?.textContent).toBe('result');
        expect(root.querySelector('p code')?.textContent).toBe('item_id');
        expect(root.querySelector('pre code')?.textContent).toContain('const item_id = 1;');
        expect(root.querySelector('a')?.getAttribute('href')).toBe('https://example.org/item_id');
    }
});

it('never creates executable nodes or loads images, including split tokens', () => {
    const host = document.createElement('div');
    const renderer = new PuiChatMarkdownRenderer(host);
    const markup = '<script>alert(1)</script><br><img onerror=x> ![Diagram](https://example.org/1.png)';
    for (const char of markup) renderer.write(char);
    renderer.end();
    expect(host.querySelector('script,img,br,iframe,object')).toBeNull();
    expect(host.textContent).toContain('<script>alert(1)</script><br><img onerror=x>');
    expect(host.textContent).toContain('Diagram');
    expect(host.querySelector('[src]')).toBeNull();
});

it('renders task list states as disabled native checkboxes', () => {
    const root = document.createElement('div');
    const renderer = new PuiChatMarkdownRenderer(root);
    renderer.write('- [x] Reviewed\n- [ ] Pending\n');
    renderer.end();
    const boxes = Array.from(root.querySelectorAll('input[type=checkbox]:disabled'));
    expect(boxes.map((item) => item.hasAttribute('checked'))).toEqual([true, false]);
});

it('only activates credential-free web links and keeps fenced code inert', () => {
    const host = document.createElement('div');
    const writer = new PuiChatMarkdownRenderer(host);
    writer.write(
        '[unsafe](javascript:evil) [relative](/path) [bad](data:text/html,foo) [user](https://secret@example.org/) '
    );
    writer.write('[safe](https://example.org/)\n\n```html\n<div>Hi</div>\n```');
    writer.end();
    expect(host.querySelectorAll('a[href]')).toHaveLength(1);
    const link = host.querySelector('a[href]');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.getAttribute('href')).toBe('https://example.org/');
    expect(host.querySelector('pre code')?.textContent).toContain('<div>Hi</div>');
});
