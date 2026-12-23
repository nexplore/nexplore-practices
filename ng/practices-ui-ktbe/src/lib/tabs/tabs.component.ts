import { NgClass } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnInit,
    Output,
    Renderer2,
    ViewChild,
    ViewEncapsulation,
} from '@angular/core';
import { NgSelectModule } from '@ng-select/ng-select';
import { FormsModule } from '@angular/forms';
import { PuibeIconArrowComponent } from '../icons/icon-arrow.component';

export interface PuibeTabSelectionItem {
    id: string;
    label: string;
}

@Component({
    standalone: true,
    selector: 'puibe-tabs',
    templateUrl: './tabs.component.html',
    styleUrls: ['./tabs.component.css', '../select/select.directive.css'],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, NgSelectModule, FormsModule, PuibeIconArrowComponent],
})
export class PuibeTabsComponent implements OnInit {
    public activeClassNames = 'bg-anthrazit text-white';

    @Input()
    public items: PuibeTabSelectionItem[];

    @Input()
    public selectedItemId: string;

    @Input()
    public ariaLabel = '';

    @Input() public showBorder = true;

    @Output()
    public selectedItemChange = new EventEmitter<string>();

    @ViewChild('arrow') public ArrowIcon: ElementRef<HTMLDivElement>;

    constructor(private renderer: Renderer2) {}

    public ngOnInit() {
        if (!this.selectedItemId && this.items.length > 0) {
            this.onChange(this.items[0].id);
        }
    }

    public onOpen() {
        this.renderer.removeClass(this.ArrowIcon.nativeElement, 'rotate-0');
        this.renderer.addClass(this.ArrowIcon.nativeElement, 'rotate-180');
    }

    public onClose() {
        this.renderer.removeClass(this.ArrowIcon.nativeElement, 'rotate-180');
        this.renderer.addClass(this.ArrowIcon.nativeElement, 'rotate-0');
    }

    public onChange(selectedItemId) {
        this.selectedItemId = selectedItemId;
        if (this.selectedItemChange) {
            this.selectedItemChange.emit(selectedItemId);
        }
    }
}
