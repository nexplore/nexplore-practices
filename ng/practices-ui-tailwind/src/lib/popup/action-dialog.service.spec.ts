import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiActionDialogService } from './action-dialog.service';
import { PUI_DIALOG_ACTIONS, PUI_DIALOG_PRESETS } from './action-dialog.types';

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

async function flush() {
    for (let i = 0; i < 5; i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        TestBed.inject(ApplicationRef).tick();
    }
}

describe('PuiActionDialogService', () => {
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

    it('passes dialog data to a specific command and keeps default actions independent', async () => {
        const { service, injector, render } = setup();
        const result = runInInjectionContext(injector, () =>
            service.showAsync(
                PUI_DIALOG_PRESETS.confirmDelete((data: { id: string }) => data.id),
                { data: { id: 'draft-42' } }
            )
        );
        const el = render();
        el.querySelector<HTMLButtonElement>('button[puibutton]')?.click();
        await flush();
        await expect(result).resolves.toBe('draft-42');
    });

    it('resolves with the result of an action command from an action map', async () => {
        const { service, injector, render } = setup();
        const result = runInInjectionContext(injector, () =>
            service.showAsync(PUI_DIALOG_PRESETS.confirmDelete(() => 'deleted', { title: 'Delete it?' }))
        );
        const el = render();
        expect(el.textContent).toContain('Delete it?');
        const buttons = Array.from(el.querySelectorAll('button')).filter((b) => b.hasAttribute('puibutton'));
        expect(buttons.length).toBe(2);

        buttons[0].click();
        await flush();
        await expect(result).resolves.toBe('deleted');
    });
});
