import { Component, ChangeDetectionStrategy } from '@angular/core';
import { LegacyCommand } from '@nexplore/practices-ui';
import { PuibeButtonDirective } from '@nexplore/practices-ui-ktbe';
import { timer } from 'rxjs';

@Component({
    selector: 'app-legacy-commands',
    standalone: true,
    imports: [PuibeButtonDirective],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './commands.component.html',
})
export class LegacyCommandsComponent {
    public simpleCommand = LegacyCommand.create(() => {
        return timer(3000);
    });

    public saveCommand = LegacyCommand.create(() => {
        return timer(6000);
    });

    public deleteCommand = LegacyCommand.create(() => {
        return timer(6000);
    });

    public blockingCommand = LegacyCommand.create(
        () => {
            return timer(4000);
        },
        {
            blocking: true,
        }
    );
}
