import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiSegmentedControlComponent } from '../segmented-control/segmented-control';
import { PuiToggleGroupComponent } from '../toggle-group/toggle-group';
import { PuiSelectableListComponent } from '../selectable-list/selectable-list';

export default {
    title: 'PUI/Choices',
    decorators: [
        moduleMetadata({
            imports: [PuiSegmentedControlComponent, PuiToggleGroupComponent, PuiSelectableListComponent],
        }),
    ],
} satisfies Meta;

const options = ['Open', 'Assigned', 'Closed'].map((label) => ({ label, id: label }));
export const CustomRows: StoryObj = {
    render: () => ({
        props: { options },
        template: `
            <ng-template #row let-option let-selected="selected">
                <strong>{{ option.label }}</strong> @if (selected) { <small>Included</small> }
            </ng-template>
            <pui-selectable-list label="Status" [options]="options" [filterable]="true" [optionTemplate]="row">
                <span slot="header">Filter by status</span>
                <span slot="empty">No matching status</span>
                <span slot="review">Included statuses</span>
            </pui-selectable-list>`,
    }),
};
export const Segments: StoryObj = {
    render: () => ({
        props: { options },
        template: '<pui-segmented-control label="View" value="Open" [options]="options" />',
    }),
};
export const Toggles: StoryObj = {
    render: () => ({ props: { options }, template: '<pui-toggle-group label="Filters" [options]="options" />' }),
};
export const List: StoryObj = {
    render: () => ({
        props: { options },
        template: '<pui-selectable-list label="Status" [options]="options" [filterable]="true" [bulk]="true" />',
    }),
};
