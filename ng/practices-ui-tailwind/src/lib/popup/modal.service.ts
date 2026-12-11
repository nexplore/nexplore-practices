import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { Injectable, TemplateRef, inject } from '@angular/core';

export type PuiModalConfig<D = unknown> = DialogConfig<D>;

@Injectable({ providedIn: 'root' })
export class PuiModalService {
    private readonly _dialog = inject(Dialog);

    private readonly _defaultConfig: DialogConfig = {
        hasBackdrop: true,
        backdropClass: 'bg-muted-foreground-subtle',
        panelClass: ['bg-surface', 'shadow-lg'],
        autoFocus: 'dialog',
        restoreFocus: true,
        disableClose: false,
        ariaModal: true,
    };

    private _dialogRef: DialogRef<unknown, unknown> | null = null;

    open<R = unknown, C = unknown, D = unknown>(
        componentOrTemplateRef: ComponentType<C> | TemplateRef<unknown>,
        config?: DialogConfig<D, R>,
    ): DialogRef<R, C> {
        const mergedConfig = { ...this._defaultConfig, ...config };
        // Use unknown generics to satisfy overload constraints; cast after
        this._dialogRef = this._dialog.open(componentOrTemplateRef as any, mergedConfig as any) as DialogRef<
            unknown,
            unknown
        >;
        return this._dialogRef as unknown as DialogRef<R, C>;
    }

    /** Closes the dialog that was opened last through this service. */
    closeRef(): void {
        if (this._dialogRef) {
            this._dialogRef.close(this._dialogRef.config.data);
            this._dialogRef = null;
        }
    }
}

/**
 * Closes the dialog a modal or flyout is rendered in (with its config data as result),
 * or falls back to the service's last opened dialog when it is not rendered inside a CDK dialog.
 */
export function closeDialog(dialogRef: DialogRef<unknown, unknown> | null, fallback: () => void): void {
    if (dialogRef) {
        dialogRef.close(dialogRef.config.data);
    } else {
        fallback();
    }
}
