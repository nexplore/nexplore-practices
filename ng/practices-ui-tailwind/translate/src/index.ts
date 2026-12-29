import { computed, DestroyRef, inject, Injectable, Provider, signal } from '@angular/core';
import {
    interpolateLabel,
    PUI_DEFAULT_LABELS,
    PUI_LABELS,
    PUI_LOCALE,
    PuiLabelKey,
    PuiLabelParams,
    PuiLabelResolver,
} from '@nexplore/practices-ui-tailwind';
import { TranslateLoader, TranslateService, TranslationObject } from '@ngx-translate/core';
import { merge, Observable, of } from 'rxjs';

const ENGLISH_LABELS = Object.fromEntries(
    Object.entries(PUI_DEFAULT_LABELS).map(([fullKey, value]) => [fullKey.replace(/^Practices\./, ''), value])
);

type LabelName = keyof typeof PUI_DEFAULT_LABELS extends `Practices.${infer Name}` ? Name : never;
const GERMAN_LABELS: Record<LabelName, string> = {
    Chat_user: 'Du',
    Chat_assistant: 'Assistent',
    Chat_log: 'Unterhaltung',
    Chat_reasoning: 'Überlegungen',
    Chat_sources: 'Quellen',
    Chat_suggestions: 'Vorschläge',
    Chat_send: 'Senden',
    Chat_copy: 'Nachricht kopieren',
    Chat_copied: 'Kopiert',
    Chat_copyFailed: 'Kopieren fehlgeschlagen. Markiere den Text, um ihn manuell zu kopieren.',
    Chat_edit: 'Nachricht bearbeiten',
    Chat_sendEdit: 'Änderung senden',
    Chat_cancelEdit: 'Abbrechen',
    Chat_retry: 'Erneut fragen',
    Chat_versions: 'Nachrichtenversionen',
    Chat_position: 'Version {{index}} von {{count}}',
    Chat_previous: 'Vorherige Version',
    Chat_next: 'Nächste Version',
    Chat_hideView: 'Ergebnis ausblenden',
    Chat_showView: 'Ergebnis anzeigen',
    Chat_pin: 'Anheften',
    Chat_float: 'Chat lösen',
    Chat_left: 'Chat nach links verschieben',
    Chat_right: 'Chat nach rechts verschieben',
    Chat_full: 'Vollbild',
    Chat_minimize: 'Chat minimieren',
    Chat_stop: 'Stoppen',
    Chat_prompt: 'Nachricht',
    Chat_model: 'Modell',
    Chat_chooseModel: 'Modell auswählen',
    Chat_latest: 'Neueste Nachricht',
    Chat_input: 'Argumente',
    Chat_resize: 'Chatbreite mit den Pfeiltasten ändern. Mit der Eingabetaste zurücksetzen.',
    Chat_requestDetails: 'Details zur Anfrage',
    Chat_review: 'Aktion bestätigen',
    Chat_output: 'Ergebnis',
    Chat_confirm: '{{name}}?',
    Chat_allow: 'Einmal erlauben',
    Chat_deny: 'Ablehnen',
    Chat_queued: 'Wartet',
    Chat_running: 'Ein Werkzeug wird ausgeführt',
    Chat_complete: 'Abgeschlossen',
    Chat_declined: 'Abgelehnt',
    Chat_cancelled: 'Abgebrochen',
    Chat_error: 'Etwas ist schiefgelaufen. Versuche es erneut.',
    Chat_approval: 'Wartet auf deine Entscheidung',
    Chat_idle: 'Antwort vollständig',
    Chat_stopped: 'Angehalten',
    Chat_streaming: 'Eine Antwort wird geschrieben',
    Chat_toolError: 'Aufruf fehlgeschlagen',
    Chat_linkRequest: 'Diesen externen Link öffnen?',
    Chat_linkOpen: 'Link öffnen',
    Chat_interactive: 'Interaktiv',
    Chat_resume: 'Prüfung fortsetzen',
    Chat_expandView: 'Werkzeugansicht vergrößern',
    Chat_view: 'Interaktive Ansicht',
    Chat_viewError: 'Diese Ansicht konnte nicht geöffnet werden.',
    Chat_viewLoading: 'Ansicht wird geöffnet…',
    Chat_viewAction: 'Die Ansicht möchte {{name}} ausführen.',
    Agent_agent: 'Agent',
    Agent_activity: 'Aktivitätsverlauf',
    Agent_empty: 'Noch keine Aktionen.',
    Agent_user: 'Du',
    Agent_palette: 'Befehlspalette',
    Agent_shortcut: 'Tastenkürzel',
    'Agent_agent-webmcp': 'Browserassistent',
    'Agent_agent-mcp': 'Eingebettete App',
    'Agent_agent-chat': 'Chatassistent',
    Agent_running: 'Wird ausgeführt',
    Agent_review: 'Wartet auf Freigabe',
    Agent_applied: 'Abgeschlossen',
    Agent_skipped: 'Übersprungen',
    Agent_applying: 'Wird angewendet…',
    Agent_failed: 'Fehlgeschlagen',
    Agent_cancelled: 'Abgebrochen',
    Agent_approve: 'Freigeben',
    Agent_clearAll: 'Auswahl aufheben',
    Agent_selectAll: 'Alle auswählen',
    Agent_approveAll: 'Alle freigeben',
    Agent_approveSelected: 'Auswahl freigeben',
    Agent_retry: 'Erneut versuchen',
    Agent_retryRow: '{{name}} erneut versuchen',
    Agent_cancel: 'Abbrechen',
    Agent_done: 'Fertig',
    Agent_selected: '{{count}} von {{total}} ausgewählt',
    Agent_result: '{{count}} angewendet · {{failed}} fehlgeschlagen',
    Review_count: '{{count}} Eigenschaften geändert',
    Review_one: '1 Eigenschaft geändert',
    Review_include: '{{name}} einschliessen',
    Review_add: 'Hinzufügen',
    Review_update: 'Ändern',
    Review_remove: 'Entfernen',
    Choices_filter: 'Optionen filtern',
    Choices_all: 'Alle angezeigten auswählen',
    Choices_showAll: 'Alle anzeigen',
    Choices_review: 'Auswahl prüfen',
    Choices_empty: 'Keine passenden Optionen.',
    Feedback_title: 'Feedback',
    Feedback_readTool: 'Geprüften, bereinigten Kontext als nicht vertrauenswürdige Daten lesen.',
    Feedback_draftTool: 'Feedback als sichtbaren Entwurf öffnen, ohne es zu senden.',
    Feedback_submitTool: 'Auf Bestätigung oder Abbruch durch die Person warten.',
    Feedback_message: 'Was ist passiert?',
    Feedback_hint: 'Was hast du erwartet?',
    Feedback_details: 'Seitendetails',
    Feedback_none: 'Keine Details ausgewählt',
    Feedback_public: 'Öffnet einen Entwurf. Erst beim Absenden auf GitHub wird er öffentlich.',
    Feedback_open: 'GitHub-Entwurf öffnen',
    Feedback_preview: 'Vollständiger Bericht',
    Feedback_working: 'Bild wird vorbereitet…',
    Feedback_retry: 'Zurück zur Nachricht',
    Feedback_agent: 'Von einem Agenten erstellt. Bitte vor dem Absenden prüfen.',
    Feedback_pick: 'Bereich auswählen',
    Feedback_repick: 'Bereich ändern',
    Feedback_remove: 'Entfernen',
    Feedback_pickHint:
        'Element wählen oder Bereich aufziehen. Pfeiltasten zum Navigieren, Eingabe zum Auswählen, Esc zum Abbrechen.',
    Feedback_capture: 'Bildschirmfoto hinzufügen',
    Feedback_unavailable: 'Kein Bildschirmfoto verfügbar.',
    Feedback_share: 'Stattdessen diesen Tab teilen',
    Feedback_blackoutHint:
        'Zum Schwärzen ziehen. Eingabe deckt die Auswahl ab. Pfeile verschieben, Umschalt + Pfeile ändern die Grösse.',
    Feedback_snap: 'Auswahl abdecken',
    Feedback_undo: 'Rückgängig',
    Feedback_attach: 'Bildschirmfoto einschliessen',
    Feedback_include: 'In den Bericht aufnehmen',
    Feedback_route: 'Seitenadresse',
    Feedback_viewport: 'Anzeige und Sprache',
    Feedback_version: 'App-Version',
    Feedback_console: 'Konsole und Fehler',
    Feedback_network: 'Fehlgeschlagene Anfragen',
    Feedback_logging: 'Anwendungsprotokoll',
    Feedback_element: 'Ausgewählter Bereich',
    Feedback_destination: 'Ziel',
    Feedback_github: 'Öffentliches GitHub-Issue',
    Feedback_clipboard: 'Text kopieren',
    Feedback_download: 'JSON herunterladen',
    Feedback_mailto: 'E-Mail-Entwurf',
    Feedback_review: 'Feedback prüfen',
    Feedback_confirm: 'Bestätigen',
    Feedback_edit: 'Bearbeiten',
    Feedback_handoff: 'Entwurf vor dem Absenden in der anderen App prüfen.',
    Feedback_sent: 'Feedback gesendet.',
    Feedback_copied: 'Berichtstext kopiert.',
    Feedback_downloaded: 'Download angefordert.',
    Feedback_failed: 'Bericht konnte nicht abgeschlossen werden. Nachricht ändern oder anderes Ziel auswählen.',
    Feedback_manual: 'Zwischenablage nicht verfügbar. Bericht herunterladen, um alle Details zu behalten.',
    Feedback_tooLong: 'Bericht zu lang. Bitte kopieren oder herunterladen.',
    Feedback_pasteImage: 'Kopiertes Bild vor dem Absenden in den GitHub-Entwurf einfügen.',
    Feedback_pasteText: 'Entwurf gekürzt. Vollständigen Text aus der Zwischenablage einsetzen.',
    Blocks_back: 'Zurück',
    Blocks_close: 'Schliessen',
    Blocks_finish: 'Abschliessen',
    Blocks_menu: 'Menü',
    Blocks_more: 'Mehr',
    Blocks_nav: 'Navigation',
    Blocks_next: 'Weiter',
    Blocks_stepCount: '{{index}} von {{count}}',
    Blocks_checking: 'Antworten werden geprüft…',
    Blocks_skipStep: 'Überspringen',
    Blocks_stepInvalid: 'Prüfen Sie die Antworten in diesem Schritt, bevor Sie fortfahren.',
    Blocks_notifications: 'Benachrichtigungen',
    Blocks_skip: 'Zum Inhalt',
    Blocks_toc: 'Auf dieser Seite',
    Labels_Optional: 'optional',
    Blocks_searchFailed: 'Suche nicht verfügbar',
    Blocks_clear: 'Alle löschen',
    Blocks_commands: 'Befehle',
    Blocks_documents: 'Dokumente',
    Blocks_noDocuments: 'Keine offenen Dokumente',
    Blocks_splitRight: 'Nach rechts teilen',
    Blocks_splitLeft: 'Nach links teilen',
    Blocks_splitUp: 'Nach oben teilen',
    Blocks_splitDown: 'Nach unten teilen',
    Blocks_moveTo: 'In Gruppe verschieben',
    Blocks_join: 'Alle Gruppen zusammenführen',
    Blocks_edit: 'Bearbeiten',
    Blocks_empty: 'Keine Ergebnisse',
    Blocks_failed: 'Speichern fehlgeschlagen',
    Blocks_toggleSidebar: 'Seitenleiste ein- oder ausblenden',
    Blocks_help: 'Tastenkürzel',
    Blocks_modified: 'Geändert',
    Blocks_pin: 'Anheften',
    Blocks_pinned: 'Angeheftet',
    Blocks_read: 'Als gelesen markieren',
    Blocks_recent: 'Zuletzt verwendet',
    Blocks_save: 'Speichern',
    Blocks_search: 'Suche',
    Blocks_undo: 'Rückgängig',
    Blocks_unpin: 'Lösen',
    Blocks_actions: 'Aktionen',
    Blocks_list: 'Liste',
    Blocks_refresh: 'Aktualisieren',
    Blocks_release: 'Zum Aktualisieren loslassen',
    Blocks_resize: 'Grösse ändern',
    Labels_Pending: 'wird geladen',
    Labels_DatePicker_Placeholder: 'TT.MM.JJJJ',
    Labels_DatePicker_Placeholder_Month: 'MM.JJJJ',
    Labels_DatePicker_Placeholder_Year: 'JJJJ',
    Labels_DatePicker_SelectedDate: 'Ausgewähltes Datum:',
    Labels_DatePicker_NoSelectedDate: 'Kein Datum ausgewählt.',
    Labels_DatePicker_NoSelectedDate_Month: 'Kein Monat ausgewählt.',
    Labels_DatePicker_NoSelectedDate_Year: 'Kein Jahr ausgewählt.',
    Labels_DatePicker_Open: 'Kalender öffnen',
    Labels_DatePicker_Calendar: 'Kalender',
    Labels_DatePicker_Calendarweek: 'Kalenderwoche',
    Labels_DatePicker_CalendarweekShort: 'KW',
    Labels_DatePicker_Max: 'Maximum',
    Labels_DatePicker_Min: 'Minimum',
    Labels_DatePicker_NextMonth: 'Nächster Monat',
    Labels_DatePicker_NextYear: 'Nächstes Jahr',
    Labels_DatePicker_PrevMonth: 'Vorheriger Monat',
    Labels_DatePicker_PrevYear: 'Vorheriges Jahr',
    Labels_DatePicker_ChangeViewYear: 'Zur Jahresansicht',
    Labels_DatePicker_ChangeViewMonth: 'Zur Monatsansicht',
    Labels_DatePicker_ChangeToday: 'Zu Heute springen',
    Labels_DatePicker_Input_Format: 'Eingabeformat: {{format}}.',
    Labels_DatePicker_Input_Keyboard: 'Mit "Enter" oder "Space" wird ein Kalender geöffnet.',
    Labels_DatePicker_KeyboardSubmit:
        'Mit "Enter" oder "Space" wird das ausgewählte Datum eingetragen und der Kalender geschlossen.',
    Labels_DatePicker_HelpDescription:
        'Die Daten können mit den Pfeiltasten navigiert werden. Halte "PageUp/PageDown" um über Monate zu springen und "Shift+PageUp/PageDown" um über Jahre zu springen. Mit der Taste "Home" oder "End" kann auf den ersten oder letzten Tag der Woche gesprungen werden.',
    Labels_DatePicker_HelpDescription_Month:
        'Die Monate können mit den Pfeiltasten navigiert werden. Halte "PageUp/PageDown" um über Jahre zu springen und "Shift+PageUp/PageDown" um über Jahrzehnte zu springen. Mit der Taste "Home" oder "End" kann auf den ersten oder letzten Monat des Jahres gesprungen werden.',
    Labels_DatePicker_HelpDescription_Year:
        'Die Jahre können mit den Pfeiltasten navigiert werden. Halte "PageUp/PageDown" um über Seiten zu springen. Mit der Taste "Home" oder "End" kann auf das erste oder letzte Jahr der aktuellen Seite gesprungen werden.',
    Labels_Table_FirstPage: 'Zur ersten Seite',
    Labels_Table_LastPage: 'Zur letzten Seite',
    Labels_Table_NextPage: 'Zur nächsten Seite',
    Labels_Table_PreviousPage: 'Zur vorherigen Seite',
    Labels_Table_CurrentPage: 'Aktuelle Seite',
    Labels_Table_TotalPage: 'Gesamtzahl Seiten',
    Labels_Table_Of: 'von',
    Labels_Table_NoMoreDataAvailable: 'Keine weiteren Daten',
    Labels_Table_Ascending: 'Aufsteigend',
    Labels_Table_Descending: 'Absteigend',
    Labels_Table_ClickToSort: 'Klicken um {{dir}} zu sortieren',
    Labels_Table_NumberOfEntries: '{{count}} Einträge wurden geladen.',
    Labels_Table_Notification_Sort: 'Tabelle wird sortiert...',
    Labels_Table_Notification_Page: 'Seite {{number}} wird geladen...',
    Labels_Table_Notification_PageSize: 'Tabellengrösse wird auf {{number}} geändert...',
    Labels_Table_Notification_Filter: 'Tabelle wird durchsucht...',
    Labels_Table_SelectRow: 'Zeile auswählen',
    Labels_Table_SelectAll: 'Alles auswählen',
    Labels_Table_NoEntries: 'Keine Einträge vorhanden',
    Labels_Table_Selection: 'Auswahl',
    Labels_Table_ResizeColumn: 'Spaltenbreite {{column}} ändern',
    Labels_Table_Columns: 'Spalten',
    Labels_Search: 'Suche',
    Labels_Select_SearchText: 'Suchtext eingeben oder auswählen',
    Labels_Select_NotFound: 'Keine Einträge gefunden',
    Labels_Select_Remove: 'Entfernen:',
    Labels_Input_NoInputValue: 'Keine Angaben',
    Labels_Input_CheckboxYes: 'Ausgewählt',
    Labels_Input_CheckboxNo: 'Nicht ausgewählt',
    Labels_ExpansionPanel: 'Klappmenü',
    Labels_Navigation_ServiceNavigation: 'Service Navigation',
    Labels_Navigation_MainNavigation: 'Main Navigation',
    Labels_Navigation_FooterNavigation: 'Footer Navigation',
    Labels_Navigation_ChooseOtherLanguage: 'Andere Sprache auswählen',
    Labels_Navigation_ActiveMenuItem: 'Aktiver Menüpunkt',
    Labels_Navigation_Close: 'Navigation schliessen',
    Labels_Navigation_Back: 'Zurück',
    Labels_Navigation_Breadcrumbs: 'Pfad',
    Labels_Navigation_Home: 'Startseite',
    Labels_Modal_Close: 'Modal schliessen',
    Labels_Dialog_Close: 'Dialog schliessen',
    Labels_Hint: 'Hinweis',
    Labels_Save: 'Speichern',
    Labels_Ok: 'Ok',
    Labels_Confirm: 'Verstanden',
    Labels_Cancel: 'Abbrechen',
    Labels_Create: 'Erstellen',
    Labels_Delete: 'Löschen',
    Labels_DeletePrompt: 'Diese Aktion kann nicht rückgängig gemacht werden, wirklich löschen?',
    Labels_DiscardChanges: 'Änderungen verwerfen',
    Labels_DiscardChangesPrompt: 'Alle ungespeicherten Änderungen gehen verloren, wenn die Seite verlassen wird.',
    Labels_Yes: 'Ja',
    Labels_No: 'Nein',
    Labels_No_File_Selected: 'Keine Datei ausgewählt',
    Labels_Choose_File: 'Datei auswählen',
    Labels_Toast_Close: 'Benachrichtigung Schliessen',
    Labels_Status_Action: 'Aktion wird ausgeführt...',
    Labels_Status_Action_Save: 'Wird gespeichert...',
    Labels_Status_Action_Save_Success: 'Speichern erfolgreich!',
    Labels_Status_Action_Delete: 'Wird gelöscht...',
    Labels_Status_Action_Delete_Success: 'Löschen erfolgreich!',
    Labels_Status_Query: 'Daten werden geladen...',
    Labels_Status_Query_List: 'Einträge werden geladen...',
    Labels_FormField_Clear_Title: 'Auswahl entfernen',
    Labels_FormField_Clear_AriaLabel: 'Auswahl entfernen',
    Labels_FormularInvalid: 'Das Formular ist nicht vollständig oder hat invalide Eingaben.',
};

/**
 * Default English and German translation tables for apps bridging `@ngx-translate/core`.
 */
export const PRACTICES_TAILWIND_TRANSLATIONS: Record<'en' | 'de', { Practices: Record<string, string> }> = {
    en: { Practices: ENGLISH_LABELS },
    de: { Practices: GERMAN_LABELS },
};

/**
 * Optional `TranslateLoader` serving the default English and German library translations.
 */
@Injectable()
export class PracticesTailwindTranslateLoader implements TranslateLoader {
    getTranslation(lang: string): Observable<TranslationObject> {
        const normalized = lang.toLowerCase().split('-')[0] as 'en' | 'de';
        return of(PRACTICES_TAILWIND_TRANSLATIONS[normalized] ?? PRACTICES_TAILWIND_TRANSLATIONS.en);
    }
}

/**
 * Optional bridge connecting `@ngx-translate/core` (`TranslateService`) to `PUI_LABELS` and `PUI_LOCALE`.
 *
 * Components stay free of `@ngx-translate/core` imports; when this provider is registered, every label lookup
 * delegates to `TranslateService.instant()` and updates reactively on language/translation changes, falling back
 * to `PUI_DEFAULT_LABELS` for untranslated keys.
 */
export function provideTranslateLabels(): Provider[] {
    return [
        {
            provide: PUI_LABELS,
            useFactory: () => {
                const translate = inject(TranslateService);
                const destroyRef = inject(DestroyRef);
                const version = signal(0);
                const sub = merge(
                    translate.onLangChange,
                    translate.onTranslationChange,
                    translate.onDefaultLangChange
                ).subscribe(() => version.update((n) => n + 1));
                destroyRef.onDestroy(() => sub.unsubscribe());

                return computed<PuiLabelResolver>(() => {
                    version();
                    return (key: PuiLabelKey, params?: PuiLabelParams) => {
                        const translated = translate.instant(key, params) as unknown;
                        if (typeof translated === 'string' && translated !== key) {
                            return translated;
                        }
                        const fallback = (PUI_DEFAULT_LABELS as Record<string, string>)[key] ?? key;
                        return interpolateLabel(fallback, params);
                    };
                });
            },
        },
        {
            provide: PUI_LOCALE,
            useFactory: () => {
                const translate = inject(TranslateService);
                const destroyRef = inject(DestroyRef);
                const locale = signal(translate.currentLang || translate.defaultLang || 'en-US');
                const sub = translate.onLangChange.subscribe((event) => {
                    if (event.lang) {
                        locale.set(event.lang);
                    }
                });
                destroyRef.onDestroy(() => sub.unsubscribe());
                return locale.asReadonly();
            },
        },
    ];
}
