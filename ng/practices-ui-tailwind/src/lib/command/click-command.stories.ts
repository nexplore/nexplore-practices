import { ChangeDetectionStrategy, Component } from '@angular/core';
import { command, PuiClickCommandDirective } from '@nexplore/practices-ng-commands';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { map, timer } from 'rxjs';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiStatusHubComponent } from '@nexplore/practices-ui-tailwind/status';

type Args = {
    enableStatusHub: boolean;
};

@Component({
    selector: 'pui-command-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective, PuiClickCommandDirective],
    template: `
        <button type="button" puiButton [clickCommand]="save">Save changes</button>
        <button type="button" [puiClickCommand]="save">Save with a native button</button>
    `,
})
class CommandExample {
    readonly save = command.action(() => timer(1500));
}

@Component({
    selector: 'pui-command-status-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective],
    template: `
        <button type="button" puiButton [clickCommand]="actions.simpleCommand">Show progress</button>
        <button type="button" puiButton [clickCommand]="actions.successCommand">Show success</button>
        <button type="button" puiButton [clickCommand]="actions.blockingCommand">Block interaction</button>
        <button type="button" puiButton [clickCommand]="actions.msgCommand">Show progress message</button>
        <button type="button" puiButton [clickCommand]="actions.blockingMsgCommand">Show blocking progress</button>
        <button type="button" puiButton [clickCommand]="actions.errorAsyncCommand">Fail after a delay</button>
        <button type="button" puiButton [clickCommand]="actions.errorCommand">Fail immediately</button>
        <button type="button" puiButton [clickCommand]="actions.withParam" [commandArgs]="{ text: '42' }">
            Pass a value
        </button>
    `,
})
class CommandStatusExample {
    readonly actions = createStatusActions();
}

const meta: Meta<Args> = {
    title: 'PUI/click-command',
    tags: ['autodocs'],
    argTypes: {
        enableStatusHub: { type: 'boolean', defaultValue: true },
    },
    decorators: [
        moduleMetadata({
            imports: [CommandExample, CommandStatusExample, PuiStatusHubComponent],
        }),
    ],
    render: () => ({}),
};

export default meta;

type Story = StoryObj<Args>;

const defaultTmpl = (args: Args) => `${args.enableStatusHub ? `<pui-status-hub></pui-status-hub>` : ``}`;

export const SimpleClickCommand: Story = {
    render: (args) => ({
        template: `${defaultTmpl(args)}<pui-command-example />`,
    }),
};

export const WithStatus: Story = {
    args: { enableStatusHub: true },
    render: (args) => ({
        template: `${defaultTmpl(args)}<pui-command-status-example />`,
    }),
};

function createStatusActions() {
    return {
        simpleCommand: command.action(() => timer(3000)),
        successCommand: command.action(() => timer(1000), { status: { successMessage: 'Yeah it worked!' } }),
        blockingCommand: command.action(() => timer(4000), { status: { blocking: true } }),
        msgCommand: command.action(() => timer(6000), { status: { progressMessage: 'Please wait...' } }),
        blockingMsgCommand: command.action(() => timer(6000), {
            status: {
                blocking: true,
                progressMessage: 'Please wait...',
                successMessage: 'The long blocking operation is finally finished!',
            },
        }),
        errorCommand: command.action(() => {
            throw new Error('I threw immedeately! ' + Math.random());
        }),
        errorAsyncCommand: command.action(() =>
            timer(1000).pipe(
                map((_) => {
                    throw new Error('Here is your error!');
                }),
            ),
        ),
        withParam: command.action((params: { text: string }) => timer(1000).pipe(map((_) => params.text)), {
            status: { successMessage: (text) => `The result is "${String(text)}"` },
        }),
    };
}
