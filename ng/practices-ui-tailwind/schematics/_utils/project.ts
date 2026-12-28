import { SchematicsException, Tree } from '@angular-devkit/schematics';
import { posix } from 'path';

interface Project {
    projectType?: string;
    root?: string;
    sourceRoot?: string;
    architect?: Record<string, Target>;
    targets?: Record<string, Target>;
}

export interface Target {
    options?: { styles?: Array<string | { input: string }>; browser?: string; main?: string };
}

export interface Application {
    name?: string;
    sourceRoot: string;
    build?: Target;
    sharedWorkspace: boolean;
}

export function readWorkspace(tree: Tree): { projects?: Record<string, Project> } {
    const content = tree.read('/angular.json');
    return content ? JSON.parse(content.toString('utf8')) : {};
}

export function resolveApplication(tree: Tree, project?: string): Application {
    const projects = readWorkspace(tree).projects ?? {};
    const names = Object.keys(projects).filter((name) => projects[name].projectType !== 'library');
    if (!project && names.length > 1) {
        throw new SchematicsException('Select an application with --project.');
    }
    const name = project ?? names[0];
    if (name && !names.includes(name)) {
        throw new SchematicsException('Unknown application: ' + name);
    }
    const selected = projects[name];
    return {
        name,
        sourceRoot: selected?.sourceRoot ?? posix.join(selected?.root ?? '', 'src'),
        build: (selected?.architect ?? selected?.targets)?.build,
        sharedWorkspace: names.length > 1,
    };
}

export function defaultDestination(app: Application): string {
    return posix.join(app.sourceRoot, 'practices-ui-tailwind');
}
