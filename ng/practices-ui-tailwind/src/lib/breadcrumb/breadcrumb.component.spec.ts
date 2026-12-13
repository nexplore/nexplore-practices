import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { provideLabels } from '../labels/labels';
import { PuiBreadcrumbComponent, PuiBreadcrumbItem } from './breadcrumb.component';
import { PuiBreadcrumbItemComponent } from './item/breadcrumb-item.component';

setupZonelessTestEnv();

@Component({
    imports: [PuiBreadcrumbComponent, PuiBreadcrumbItemComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <pui-breadcrumb [items]="items" />
    `,
})
class DataDrivenHostComponent {
    readonly items: readonly PuiBreadcrumbItem[] = [
        { label: 'Home', href: '#home', isHome: true },
        { label: 'Projects', href: '#projects' },
        { label: 'Current Page' },
    ];
}

@Component({
    imports: [PuiBreadcrumbComponent, PuiBreadcrumbItemComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <pui-breadcrumb>
            <pui-breadcrumb-item href="#docs">Docs</pui-breadcrumb-item>
            <pui-breadcrumb-item [active]="true">Components</pui-breadcrumb-item>
        </pui-breadcrumb>
    `,
})
class ProjectedHostComponent {}

describe('PuiBreadcrumbComponent', () => {
    it('renders data-driven items without a shell or router and marks the active page', async () => {
        TestBed.configureTestingModule({
            providers: [provideZonelessChangeDetection()],
        });

        const fixture = TestBed.createComponent(DataDrivenHostComponent);
        await fixture.whenStable();

        const nav = fixture.nativeElement.querySelector('pui-breadcrumb') as HTMLElement;
        expect(nav.getAttribute('role')).toBe('navigation');
        expect(nav.getAttribute('aria-label')).toBe('Breadcrumbs');

        const items = Array.from(nav.querySelectorAll('pui-breadcrumb-item')) as HTMLElement[];
        expect(items).toHaveLength(3);

        const anchors = nav.querySelectorAll('a.pui-breadcrumb-item__link');
        expect(anchors).toHaveLength(2);
        expect(anchors[0].getAttribute('href')).toBe('#home');
        expect(anchors[1].textContent?.trim()).toBe('Projects');

        const current = nav.querySelector('span.pui-breadcrumb-item__text') as HTMLElement;
        expect(current.textContent?.trim()).toBe('Current Page');
        expect(current.getAttribute('aria-current')).toBe('page');
    });

    it('supports projected items and custom labels via provideLabels()', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideZonelessChangeDetection(),
                provideLabels({ 'Practices.Labels_Navigation_Breadcrumbs': 'Trail' }),
            ],
        });

        const fixture = TestBed.createComponent(ProjectedHostComponent);
        await fixture.whenStable();

        const nav = fixture.nativeElement.querySelector('pui-breadcrumb') as HTMLElement;
        expect(nav.getAttribute('aria-label')).toBe('Trail');
        expect(nav.querySelectorAll('pui-breadcrumb-item')).toHaveLength(2);
        expect(nav.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Components');
    });
});
