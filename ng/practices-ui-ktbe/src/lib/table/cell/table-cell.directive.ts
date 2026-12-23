import { AfterViewInit, Directive, ElementRef, HostBinding, Input, OnInit, Optional } from '@angular/core';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
import { PuibeTableRowComponent } from '../row/table-row.component';
import { PuibeTableFooterComponent } from '../footer/table-footer.component';
import { ClassNames } from '../constants';
import { setHostClassNames } from '../../util/utils';

@Directive({
    standalone: true,
    selector: '[puibeTableCell]',
})
export class PuibeTableCellDirective implements OnInit, AfterViewInit {
    @HostBinding('class')
    public className = ClassNames.TABLE_CELL;

    @Input() public noPadding = false;

    constructor(
        @Optional()
        public parentRow: PuibeTableRowComponent,
        @Optional()
        public parentFooter: PuibeTableFooterComponent,
        private _elementRef: ElementRef
    ) {}

    public ngOnInit() {
        setHostClassNames(
            {
                ['border-b']: this.parentRow === null || this.parentRow.borderBottom,
                ['border-t']: this.parentRow?.borderTop,
                ['font-medium']: this.parentFooter !== null,
            },
            this._elementRef
        );
    }

    public ngAfterViewInit(): void {
        // If this method is not called after view init, then the default class name would override this one.
        setHostClassNames(
            {
                ['p-3']: !this.noPadding,
            },
            this._elementRef
        );
    }
}
