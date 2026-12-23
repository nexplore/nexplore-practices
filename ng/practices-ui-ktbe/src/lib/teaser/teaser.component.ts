import { NgClass } from '@angular/common';
import { Component, EventEmitter, forwardRef, Input, Optional, Output, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { PuibeMigratingClickCommandHostDirective } from '../command/migrating-click-command-host.directive';
import { PuibeIconArrowComponent } from '../icons/icon-arrow.component';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-teaser',
    templateUrl: './teaser.component.html',
    imports: [PuibeIconArrowComponent, NgClass],
    changeDetection: ChangeDetectionStrategy.Eager,
    hostDirectives: [
        {
            directive: forwardRef(() => PuibeMigratingClickCommandHostDirective),
            inputs: ['clickCommand', 'commandOptions', 'commandArgs'],
        },
    ],
})
export class PuibeTeaserComponent {
    @Input()
    public title: string;

    @Input()
    public titleLevel = '5';

    @Input()
    public subtitle: string;

    @Input()
    public subtitleLevel = '6';

    @Input()
    public teaserLink: string | string[]; // TODO: Refactor html to use a/button depending on type (for accessibility reasons)

    @Input()
    public navigatable: boolean;

    @Output()
    public navigate = new EventEmitter<void>();

    @Input()
    public variant: 'sand' | 'red' = 'sand';

    @Input()
    public navigationExtras: NavigationExtras = undefined;

    private _id: string = (nextUniqueId++).toString();
    @Input()
    public set id(value: string) {
        this._id = value;
    }

    public get id() {
        return this._id;
    }

    constructor(
        @Optional() private readonly _router: Router,
        @Optional() private readonly _activatedRoute: ActivatedRoute
    ) {}

    public onNavigate() {
        if (this.teaserLink) {
            this._router.navigate(
                Array.isArray(this.teaserLink) ? this.teaserLink : [this.teaserLink],
                this.navigationExtras ?? { relativeTo: this._activatedRoute }
            );
        }

        this.navigate?.emit();
    }
}
