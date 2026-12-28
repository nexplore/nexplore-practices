import { Directive, effect, ElementRef, inject, input } from '@angular/core';

@Directive({ selector: 'dialog[puiDialogViewport]' })
export class PuiDialogViewportDirective {
    readonly puiDialogViewport = input.required<boolean>();
    private readonly _dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;

    constructor() {
        effect((onCleanup) => {
            const viewport = this._dialog.ownerDocument.defaultView?.visualViewport;
            if (!viewport || !this.puiDialogViewport()) return;
            const style = this._dialog.style;
            const clear = () => {
                style.removeProperty('--pui-visible-height');
                style.removeProperty('--pui-visible-top');
            };
            const update = () => {
                if (viewport.scale !== 1 || !viewport.height) return clear();
                style.setProperty('--pui-visible-height', `${viewport.height}px`);
                style.setProperty('--pui-visible-top', `${viewport.offsetTop}px`);
            };
            update();
            viewport.addEventListener('resize', update);
            viewport.addEventListener('scroll', update);
            onCleanup(() => {
                viewport.removeEventListener('resize', update);
                viewport.removeEventListener('scroll', update);
                clear();
            });
        });
    }
}
