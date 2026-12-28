import { Rule, SchematicsException } from '@angular-devkit/schematics';
import { SHELLS } from '../_utils/config';
import { defaultDestination, resolveApplication } from '../_utils/project';
import { isSameContent, readHashDb } from '../_utils/hash-db';
import { addStylesheetImports, findGlobalStylesEntry } from '../_utils/styles-entry';
export function addShell(options: { project?: string; shell: 'sidebar' | 'topnav' }): Rule {
    return (tree) => {
        const app = resolveApplication(tree, options.project);
        const db = readHashDb(tree, app);
        const entry = db.globalStylesEntry ?? findGlobalStylesEntry(app);
        if (
            entry &&
            tree.exists(entry) &&
            !/@nexplore\/practices-ui-tailwind\/(?:styles|tailwind)\.css/.test(tree.readText(entry))
        ) {
            addStylesheetImports(tree, entry, [SHELLS], db.dest ?? defaultDestination(app));
        }
        const file = `${app.sourceRoot}/app/app-shell.ts`;
        const sidebar = options.shell === 'sidebar';
        const parts = sidebar
            ? 'PuiSidebarShellComponent, PuiSidebarComponent, PuiNavTreeComponent'
            : 'PuiTopnavShellComponent, PuiMenubarComponent';
        const nav = sidebar
            ? '<pui-sidebar><pui-nav-tree [core]="nav" /></pui-sidebar>'
            : '<pui-menubar [core]="nav" [vertical]="shell.core.compact()" />';
        const source = `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { NavigationCore, ${parts} } from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, ${parts}],
    template: \`<pui-${options.shell}-shell${sidebar ? '' : ' #shell'}>${nav}<router-outlet /></pui-${options.shell}-shell>\`,
})
export class AppShell {
    readonly nav = NavigationCore.fromRouter(inject(Router));
}
`;
        if (!tree.exists(file)) tree.create(file, source);
        else if (!isSameContent(tree.readText(file), source))
            throw new SchematicsException(`Refusing to replace ${file}`);
    };
}
