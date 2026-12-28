import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PuibeTableCellDirective } from './table-cell.directive';

@Component({
    standalone: true,
    selector: 'puibe-test-custom-cell',
    template: 'Custom cell',
    hostDirectives: [PuibeTableCellDirective],
})
class CustomCellComponent {}

@Component({
    standalone: true,
    imports: [PuibeTableCellDirective, CustomCellComponent],
    template: `
        <table>
            <tr>
                <td puibeTableCell id="attribute">Cell</td>
            </tr>
        </table>
        <puibe-test-custom-cell id="host-directive" />
    `,
})
class HostComponent {}

describe('PuibeTableCellDirective', () => {
    // The KTBE preset sets the display of the marker class `puibe-table-cell` as a base rule. The attribute is not in the DOM
    // when the directive is used as a host directive, so the marker class has to be set in both cases.
    it('sets the marker class puibe-table-cell, also when used as a host directive', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        expect(element.querySelector('#attribute')?.classList).toContain('puibe-table-cell');
        expect(element.querySelector('#host-directive')?.classList).toContain('puibe-table-cell');
        expect(element.querySelector('#host-directive')?.hasAttribute('puibeTableCell')).toBe(false);
    });
});
