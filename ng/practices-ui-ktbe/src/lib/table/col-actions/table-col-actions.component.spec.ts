import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PuibeTableColActionsComponent } from './table-col-actions.component';

@Component({
    standalone: true,
    imports: [PuibeTableColActionsComponent],
    template: `
        <puibe-table-col-actions [showOptionsMenu]="showOptionsMenu">
            <button id="action">Action</button>
        </puibe-table-col-actions>
    `,
})
class HostComponent {
    showOptionsMenu = true;
}

describe('PuibeTableColActionsComponent', () => {
    // It used to inject DestroyService without providing it, so it failed with NG0201 outside of a component providing it
    // (e.g. puibe-table).
    it('can be created outside of puibe-table and cleans up when destroyed', () => {
        const fixture = TestBed.createComponent(HostComponent);

        expect(() => fixture.detectChanges()).not.toThrow();
        expect(fixture.nativeElement.querySelector('puibe-table-col-actions')).not.toBeNull();
        expect(() => fixture.destroy()).not.toThrow();
    });
});
