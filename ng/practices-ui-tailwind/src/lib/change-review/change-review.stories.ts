import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiChangeItemComponent, PuiChangeSetComponent } from './change-review';
import { PuiDiffComponent } from './diff';

export default {
    title: 'PUI/Bulk review',
    decorators: [moduleMetadata({ imports: [PuiChangeItemComponent, PuiChangeSetComponent, PuiDiffComponent] })],
} satisfies Meta;

export const Guide: StoryObj = {
    render: () => ({
        template: `<pui-change-set heading="Guide changes">
            <pui-change-item name="Directory labels" kind="update" [expanded]="true">
                <pui-diff [change]="{kind:'text', runs:[{kind:'delete', text:'Demo '}, {kind:'keep', text:'layout'}]}" />
                <pui-diff [change]="{kind:'value', from:'Show descriptions', to:'More detail'}" />
            </pui-change-item>
            <pui-change-item name="Classic desktop" kind="update" [changes]="[{kind:'count', count:5}]" />
            <pui-change-item name="Bulk actions" kind="remove" [included]="false" [changes]="[{kind:'remove', text:'Clear selection'}]" />
        </pui-change-set>`,
    }),
};
