import { A11yModule } from '@angular/cdk/a11y';
import { booleanAttribute, ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';
import { PuiIconExplanationMarkComponent } from '../icons/icon-explanation-mark.component';

/**
 * Render a toast message with optional close button and actions.
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-toast',
    templateUrl: './toast.component.html',
    imports: [PuiIconCloseComponent, PuiIconExplanationMarkComponent, TranslateModule, A11yModule],
    host: { class: 'pui-toast' },
})
export class PuiToastComponent {
    protected readonly isShown = signal(true);

    /**
     * Whether the toast should be closeable by the user.
     */
    public readonly closeable = input(false, { transform: booleanAttribute });

    /**
     * The color-variant of the toast.
     *
     * By default, the toast will have dark-highlight background.
     */
    public readonly variant = input<'default' | 'success' | 'error' | 'info'>('default');

    /**
     *  Whether the toast should show an alert icon.
     */
    public readonly showAlertIcon = input(false, { transform: booleanAttribute });

    /**
     * Whether the toast should hide the screen reader hint.
     */
    public readonly hideScreenReaderHint = input(false, { transform: booleanAttribute });

    /**
     * Additional hint text to be announced by screen readers. By default uses 'Practices.Labels_Hint'
     */
    public readonly screenReaderHint = input<string | undefined>(undefined);

    /**
     * Event emitted when the toast is dismissed.
     */
    public readonly dismissed = output<void>();

    /**
     * Closes the toast and emits the dismissed event.
     */
    public close() {
        this.isShown.set(false);
        this.dismissed.emit();
    }
}
