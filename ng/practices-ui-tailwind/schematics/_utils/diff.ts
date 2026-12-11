type Op = { kind: ' ' | '-' | '+'; line: string };

function splitLines(text: string): string[] {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    return lines;
}

/**
 * Line operations that turn `a` into `b` (longest common subsequence; component sources are small). Lines that only
 * differ in whitespace count as equal (the app's formatter re-indents the copied files); they are shown as in `a`.
 */
function diffLines(a: string[], b: string[]): Op[] {
    const key = (line: string) => line.replace(/\s+/g, ' ').trim();
    const ka = a.map(key);
    const kb = b.map(key);
    const n = a.length;
    const m = b.length;
    const lcs: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            lcs[i][j] = ka[i] === kb[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
        }
    }
    const ops: Op[] = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
        if (ka[i] === kb[j]) {
            ops.push({ kind: ' ', line: a[i++] });
            j++;
        } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
            ops.push({ kind: '-', line: a[i++] });
        } else {
            ops.push({ kind: '+', line: b[j++] });
        }
    }
    while (i < n) ops.push({ kind: '-', line: a[i++] });
    while (j < m) ops.push({ kind: '+', line: b[j++] });
    return ops;
}

/**
 * Unified diff (like `git diff`) from `oldText` to `newText` with `context` lines around each change.
 * Returns an empty string if the texts only differ in line endings.
 */
export function unifiedDiff(oldName: string, newName: string, oldText: string, newText: string, context = 3): string {
    const a = splitLines(oldText);
    const b = splitLines(newText);
    const ops = diffLines(a, b);
    if (ops.every((op) => op.kind === ' ')) return '';

    const out = [`--- ${oldName}`, `+++ ${newName}`];
    let index = 0;
    while (index < ops.length) {
        while (index < ops.length && ops[index].kind === ' ') index++;
        if (index >= ops.length) break;
        const start = Math.max(0, index - context);
        let end = index;
        // Extend the hunk while the next change is close enough to share context
        for (let k = index; k < ops.length; k++) {
            if (ops[k].kind !== ' ') end = k;
            else if (k - end > context * 2) break;
        }
        const stop = Math.min(ops.length, end + context + 1);
        let oldLine = 1;
        let newLine = 1;
        for (let k = 0; k < start; k++) {
            if (ops[k].kind !== '+') oldLine++;
            if (ops[k].kind !== '-') newLine++;
        }
        const hunk = ops.slice(start, stop);
        const oldCount = hunk.filter((op) => op.kind !== '+').length;
        const newCount = hunk.filter((op) => op.kind !== '-').length;
        out.push(
            `@@ -${oldCount ? oldLine : oldLine - 1},${oldCount} +${newCount ? newLine : newLine - 1},${newCount} @@`,
        );
        hunk.forEach((op) => out.push(op.kind + op.line));
        index = stop;
    }
    return out.join('\n');
}
