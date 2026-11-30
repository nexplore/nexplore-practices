import { NgModule } from '@angular/core';
import { PuiComboboxOptionDirective } from './lib/combobox/combobox-option.directive';
import { PuiComboboxComponent } from './lib/combobox/combobox.component';
import { PuiSelectOptionComponent } from './lib/select/select-option.component';
import { PuiSelectDirective } from './lib/select/select.directive';

const DEFAULT_SELECT_COMPONENT_IMPORTS = [
    PuiSelectDirective,
    PuiSelectOptionComponent,
    PuiComboboxComponent,
    PuiComboboxOptionDirective,
];
@NgModule({
    imports: DEFAULT_SELECT_COMPONENT_IMPORTS,
    exports: DEFAULT_SELECT_COMPONENT_IMPORTS,
})
export class PracticesTailwindSelectComponentsModule {}
