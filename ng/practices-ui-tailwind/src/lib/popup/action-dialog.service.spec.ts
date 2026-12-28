import { ApplicationRef, getDebugNode, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiActionDialogService } from './action-dialog.service';
import { PUI_DIALOG_ACTIONS, PUI_DIALOG_PRESETS } from './action-dialog.types';
import { PuiModalService } from './modal.service';

setupZonelessTestEnv();

function setup() {
    TestBed.configureTestingModule({
        // The services are provided in the root injector, no providers needed
        imports: [],
    });
    const service = TestBed.inject(PuiActionDialogService);
    const injector = TestBed.inject(Injector);
    const render = () => {
        TestBed.inject(ApplicationRef).tick();
        return document.querySelector('pui-action-dialog') as HTMLElement;
    };
    return { service, injector, render };
}

function dialogContainer(element: HTMLElement) {
    const container = element.closest('[role="dialog"]');
    if (!container) throw new Error('Expected the action dialog to be mounted inside a dialog container');
    return container;
}

async function flush() {
    for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        TestBed.inject(ApplicationRef).tick();
    }
}

describe('PuiActionDialogService', () => {
    it('names a confirmation with its visible heading and describes it with the prompt', async () => {
        const { service, render } = setup();
        const result = service.showAsync(PUI_DIALOG_PRESETS.confirmDelete(() => true));
        const element = render();
        const dialog = dialogContainer(element);
        const heading = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '');
        const prompt = document.getElementById(dialog.getAttribute('aria-describedby') ?? '');
        expect(heading?.textContent?.trim()).toBe('Delete');
        expect(prompt?.textContent?.trim()).toBe('This cannot be undone. Delete anyway?');
        expect(element.querySelectorAll('h1,[role="heading"]')).toHaveLength(1);
        TestBed.inject(PuiModalService).closeRef();
        await expect(result).resolves.toBe(false);
    });

    it('preserves a custom dialog id, name and description', async () => {
        const { service, render } = setup();
        const result = service.showAsync(
            PUI_DIALOG_PRESETS.confirmDelete(() => true),
            {
                id: 'delete-record',
                ariaLabel: 'Delete draft',
                ariaDescribedBy: 'details',
            }
        );
        const dialog = dialogContainer(render());
        expect(dialog.id).toBe('delete-record');
        expect(dialog.getAttribute('aria-label')).toBe('Delete draft');
        expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
        expect(dialog.getAttribute('aria-describedby')).toBe('details');
        TestBed.inject(PuiModalService).closeRef();
        await expect(result).resolves.toBe(false);
    });

    it('uses a text-only prompt once when no title is provided', async () => {
        const { service, render } = setup();
        const result = service.showAsync({ content: 'Keep editing?', actions: { CANCEL: false } });
        const dialog = dialogContainer(render());
        const name = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '');
        expect(name?.textContent?.trim()).toBe('Keep editing?');
        expect(dialog.hasAttribute('aria-describedby')).toBe(false);
        TestBed.inject(PuiModalService).closeRef();
        await expect(result).resolves.toBe(false);
    });

    it.each(['Save', 'Cancel', 'Dismiss'])(
        'runs the cancel command only once on cancellation or dismissal (%s)',
        async (action) => {
            const { service, render } = setup();
            const cancel = jest.fn(() => 'cancelled');
            const result = service.showAsync({ actions: { SAVE: () => 'saved', CANCEL: cancel } });
            const el = render();
            if (action === 'Dismiss') TestBed.inject(PuiModalService).closeRef();
            else
                Array.from(el.querySelectorAll('button'))
                    .find((button) => button.textContent?.trim() === action)
                    ?.click();
            await expect(result).resolves.toBe(action === 'Save' ? 'saved' : 'cancelled');
            expect(cancel).toHaveBeenCalledTimes(action === 'Save' ? 0 : 1);
            expect(document.querySelector('pui-action-dialog')).toBeNull();
        }
    );

    it('removes the dialog and rejects on a failed action without firing cancel', async () => {
        const { service, render } = setup();
        const failure = new Error('Save failed');
        const cancel = jest.fn(() => false);
        const result = service.showAsync({
            errorClosesDialog: true,
            actions: { SAVE: () => Promise.reject(failure), CANCEL: cancel },
        });
        const rejected = expect(result).rejects.toBe(failure);
        render().querySelector('button[puibutton]')?.dispatchEvent(new MouseEvent('click'));
        await rejected;
        await flush();
        expect(cancel).not.toHaveBeenCalled();
        expect(document.querySelector('pui-action-dialog')).toBeNull();
    });

    it('allows a retry after a recoverable failure without changing the supplied action', async () => {
        const { service, render } = setup();
        const save = jest
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(new Error('Try again'))
            .mockResolvedValue('saved');
        const action = Object.freeze({ label: 'Save', command: save });
        const result = service.showAsync({ actions: [action] });
        const button = render().querySelector<HTMLButtonElement>('button[puibutton]');
        button?.click();
        await flush();
        expect(button?.isConnected).toBe(true);
        button?.click();
        await expect(result).resolves.toBe('saved');
        expect(save).toHaveBeenCalledTimes(2);
        expect(action.command).toBe(save);
    });

    it('does not restart a pending cancel command when the dialog is dismissed', async () => {
        const { service, render } = setup();
        let finish!: (value: string) => void;
        const pending = new Promise<string>((resolve) => {
            finish = resolve;
        });
        const cancel = jest.fn(() => pending);
        const result = service.showAsync({ actions: { CANCEL: cancel } });
        render().querySelector<HTMLButtonElement>('button[puibutton]')?.click();
        TestBed.inject(PuiModalService).closeRef();
        await Promise.resolve();
        finish('cancelled');
        await expect(result).resolves.toBe('cancelled');
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('renders title, content and actions passed through the config', async () => {
        const { service, injector, render } = setup();
        const result = runInInjectionContext(injector, () =>
            service.showAsync({
                title: 'My title',
                content: 'My content',
                actions: [
                    { ...PUI_DIALOG_ACTIONS.OK, label: 'Okay' },
                    { ...PUI_DIALOG_ACTIONS.CANCEL, label: 'Nope' },
                ],
            })
        );
        const el = render();
        expect(el.textContent).toContain('My title');
        expect(el.textContent).toContain('My content');
        const labels = Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());
        expect(labels).toEqual(expect.arrayContaining(['Okay', 'Nope']));

        Array.from(el.querySelectorAll('button'))
            .find((b) => b.textContent?.trim() === 'Okay')
            ?.click();
        await flush();
        await expect(result).resolves.toEqual(expect.objectContaining({ label: 'Okay' }));
        expect(document.querySelector('pui-action-dialog')).toBeNull();
    });

    it('creates the delete preset in an event handler and applies the delete status only when confirmed', async () => {
        const { service, render } = setup();
        const remove = jest.fn(() => 'deleted');
        const result = service.showAsync(PUI_DIALOG_PRESETS.confirmDelete(remove, { title: 'Delete it?' }));
        const el = render();
        expect(el.textContent).toContain('Delete it?');
        expect(remove).not.toHaveBeenCalled();
        expect(getDebugNode(el)?.componentInstance.actions()[0].command.options.status.statusCategory).toBe(
            'action-delete'
        );
        const buttons = Array.from(el.querySelectorAll('button')).filter((b) => b.hasAttribute('puibutton'));
        expect(buttons.length).toBe(2);

        buttons[0].click();
        await flush();
        await expect(result).resolves.toBe('deleted');
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it('keeps the delete action idle when cancelling a preset created outside dependency injection', async () => {
        const { service, render } = setup();
        const remove = jest.fn(() => Promise.resolve(true));
        const result = service.showAsync(PUI_DIALOG_PRESETS.confirmDelete(remove));
        render().querySelectorAll<HTMLButtonElement>('button[puibutton]')[1].click();
        await expect(result).resolves.toBe(false);
        expect(remove).not.toHaveBeenCalled();
    });
});
