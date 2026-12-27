import { LOCALE_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';

export const webMcpEnabled = signal(false);
export function viewProviders() {
    return [provideZonelessChangeDetection(), { provide: LOCALE_ID, useValue: 'en-CH' }, provideLucideIcons()];
}
