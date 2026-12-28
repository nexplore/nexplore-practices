import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiBatchReview, PuiBatchReviewComponent } from './batch-review';
import { isPuiChangeSet, PuiChangeSetDto } from './change-set-dto';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });
const proposal: PuiChangeSetDto = {
    version: 1,
    summary: 'Review three records',
    rows: [
        { id: 'a', name: 'Ink', kind: 'add', changes: [{ kind: 'add', text: 'Black' }] },
        { id: 'b', name: 'Pen', kind: 'update', changes: [{ kind: 'status', from: 'New', to: 'Ready' }] },
        { id: 'c', name: 'Pad', kind: 'remove', changes: [{ kind: 'remove', text: 'Paper' }] },
    ],
};

it('initializes a batch without mutating signals in a derived view', () => {
    const state = computed(() => new PuiBatchReview(proposal, async () => []));
    expect(state().selected()).toEqual(['a', 'b']);
});

it('round-trips a versioned DTO and rejects duplicates, unknown fields and malformed diffs', () => {
    expect(isPuiChangeSet(JSON.parse(JSON.stringify(proposal)))).toBe(true);
    const row = proposal.rows[0];
    for (const invalid of [
        { version: 2 },
        { rows: [] },
        { rows: [row, row] },
        { rows: [{ ...row, changes: [{ kind: 'move' }] }] },
        { rows: [{ ...row, changes: [{ kind: 'text', runs: [{ kind: 'hidden', text: 'x' }] }] }] },
        { commit: true },
    ])
        expect(isPuiChangeSet({ ...proposal, ...invalid })).toBe(false);
});

it('uses the existing change items, opens details and approves only the selection', async () => {
    const state = new PuiBatchReview(proposal, async (ids) => ids.map((id) => ({ id, status: 'applied' })));
    const fixture = TestBed.createComponent(PuiBatchReviewComponent);
    fixture.componentRef.setInput('review', state);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('pui-change-item')).toHaveLength(3);
    host.querySelector('summary')?.click();
    expect(host.querySelector('details')?.open).toBe(true);
    expect(host.querySelector('pui-diff')?.textContent).toContain('Black');
    host.querySelector('input')?.click();
    expect(state.selected()).toEqual(['b']);
    await state.approve();
    expect(state.results()).toEqual([{ id: 'b', status: 'applied' }]);
    expect(state.status('a')).toBe('skipped');
    expect(state.status('c')).toBe('skipped');
});

it('applies all once and retries only the failed row, even after a missing acknowledgement', async () => {
    const calls: (readonly string[])[] = [];
    const state = new PuiBatchReview(proposal, async (ids) => {
        calls.push(ids);
        return ids.filter((id) => calls.length > 1 || id !== 'b').map((id) => ({ id, status: 'applied' }));
    });
    const pending = state.approve(true);
    state.approve(true);
    await pending;
    expect(state.failed()).toBe(1);
    expect(state.status('b')).toBe('failed');
    await state.retry('a');
    await state.retry('b');
    expect(state.failed()).toBe(0);
    expect(calls).toEqual([['a', 'b', 'c'], ['b']]);
});

it('keeps a declined selection editable and preserves previous acknowledgements on a declined retry', async () => {
    let pass = 0;
    const review = new PuiBatchReview(proposal, async () =>
        ++pass === 2 ? [{ id: 'b', status: 'failed', error: 'Busy' }] : 'declined'
    );
    review.batch.include('a', false);
    await review.approve();
    expect(review.selected()).toEqual(['b']);
    expect(review.busy()).toBe(false);
    expect(review.approved()).toBe(false);
    expect(review.results()).toEqual([]);
    await review.approve();
    await review.retry('b');
    expect(review.error('b')).toBe('Busy');
    expect(review.results()).toHaveLength(1);
});

it('aborts the request and ignores late acknowledgements', async () => {
    let signal: AbortSignal | undefined;
    const state = new PuiBatchReview(proposal, async (ids, stop) => {
        signal = stop;
        return ids.map((id) => ({ id, status: 'applied' }));
    });
    const pending = state.approve();
    state.abort();
    await pending;
    expect(signal?.aborted).toBe(true);
    expect(state.results()).toEqual([]);
});

it('uses one approval target for the current selection, including explicit bulk selection of removals', async () => {
    const sent: (readonly string[])[] = [];
    const review = new PuiBatchReview(proposal, async (ids) => {
        sent.push(ids);
        return ids.map((id) => ({ id, status: 'applied' }));
    });
    const fixture = TestBed.createComponent(PuiBatchReviewComponent);
    fixture.componentRef.setInput('review', review);
    await fixture.whenStable();
    const host = fixture.nativeElement;
    const toggle = host.querySelector('header button');
    const approve = host.querySelector('footer button:last-child');
    expect(host.querySelectorAll('footer button')).toHaveLength(2);
    expect(approve.textContent).toContain('Approve selection');
    toggle.click();
    await fixture.whenStable();
    expect(review.selected()).toEqual(['a', 'b', 'c']);
    expect(approve.textContent).toContain('Approve all');
    expect(toggle.textContent).toContain('Clear all');
    toggle.click();
    await fixture.whenStable();
    expect(approve.disabled).toBe(true);
    host.querySelectorAll('pui-change-item input')[1].click();
    await fixture.whenStable();
    expect(approve.textContent).toContain('Approve selection');
    approve.click();
    await fixture.whenStable();
    expect(sent).toEqual([['b']]);
});

it('opens failed rows first, retains the original order in the proposal, and retries just that row', async () => {
    const sent: (readonly string[])[] = [];
    const review = new PuiBatchReview(proposal, async (ids) => {
        sent.push(ids);
        return ids.map((id) =>
            id === 'b' && sent.length === 1 ? { id, status: 'failed', error: 'Locked' } : { id, status: 'applied' }
        );
    });
    const fixture = TestBed.createComponent(PuiBatchReviewComponent);
    fixture.componentRef.setInput('review', review);
    await fixture.whenStable();
    const host = fixture.nativeElement;
    const rows = host.querySelector('.pui-batch-rows');
    rows.scrollTop = 100;
    await review.approve();
    await fixture.whenStable();
    const first = rows.querySelector('pui-change-item');
    expect(first.querySelector('details').open).toBe(true);
    expect(first.querySelector('summary').textContent).toContain('Pen');
    expect(first.querySelector('[role=alert]').textContent).toBe('Locked');
    expect(rows.scrollTop).toBe(0);
    expect(proposal.rows[0].name).toBe('Ink');
    const retry = first.querySelector('button');
    expect(retry.getAttribute('aria-label')).toBe('Retry Pen');
    retry.click();
    await fixture.whenStable();
    expect(sent).toEqual([['a', 'b'], ['b']]);
    expect(review.failed()).toBe(0);
    expect(host.querySelector('[role=status]').textContent).toContain('2 applied');
});
