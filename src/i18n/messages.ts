import { lang, type Lang } from './index';

// Core texts. Widgets bring their own texts.
const de = {
  customize: 'Anpassen',
  done: 'Fertig',
  undo: 'Widerrufen',
  empty: 'Noch keine Widgets. Über „Anpassen“ fügst du welche hinzu.',
  panelTitle: 'Widgets',
  panelHint: 'Größe wählen, dann auf ein freies Feld ziehen oder mit + hinzufügen.',
  layoutHint: 'Layout als Datei sichern oder auf einem anderen Gerät laden',
  export: 'Exportieren',
  import: 'Importieren',
  language: 'Sprache',
  languageAuto: 'Automatisch',
  shortcuts: 'Tastaturkürzel',
  keyHintE: 'Taste E',
  noFreeCell: 'Für diese Größe ist kein Feld mehr frei.',
  invalidFile: 'Diese Datei ist kein EZStart-Layout.',
  imported: 'Layout importiert',
  noRoomInRow: 'In dieser Zeile ist dafür kein Platz',
  widgetFailed: 'Widget konnte nicht geladen werden.',
  removed: (name: string) => `${name} entfernt`,
  add: (name: string) => `${name} hinzufügen`,
  remove: (name: string) => `${name} entfernen`,
  removeItem: (n: number) => `Eintrag ${n} entfernen`,
  sizeOf: (name: string) => `Größe von ${name}`,
  settingsFor: (name: string) => `Einstellungen für ${name}`,
  widgetLabel: (name: string, size: string, row: number, col: number) => `${name}, ${size}, Zeile ${row}, Spalte ${col}`,
  shortcutsEverywhere: 'Überall',
  shortcutSearch: 'Suchfeld auswählen',
  shortcutEdit: 'Anpassen ein- und ausschalten',
  shortcutHelp: 'Diese Übersicht',
  shortcutClose: 'Schließen',
  shortcutsEditing: 'Beim Anpassen, wenn ein Widget ausgewählt ist',
  shortcutNext: 'Nächstes Widget',
  shortcutMove: 'Widget verschieben',
  shortcutRemove: 'Widget entfernen',
  keyDelete: 'Entf',
};

export type Messages = typeof de;

const en: Messages = {
  customize: 'Customize',
  done: 'Done',
  undo: 'Undo',
  empty: 'No widgets yet. Add some with “Customize”.',
  panelTitle: 'Widgets',
  panelHint: 'Pick a size, then drag onto a free cell or add with +.',
  layoutHint: 'Save the layout as a file or load it on another device',
  export: 'Export',
  import: 'Import',
  language: 'Language',
  languageAuto: 'Automatic',
  shortcuts: 'Keyboard Shortcuts',
  keyHintE: 'Key E',
  noFreeCell: 'There is no free cell left for this size.',
  invalidFile: 'This file is not an EZStart layout.',
  imported: 'Layout imported',
  noRoomInRow: 'There is no room for this in the row',
  widgetFailed: 'The widget could not be loaded.',
  removed: (name) => `${name} removed`,
  add: (name) => `Add ${name}`,
  remove: (name) => `Remove ${name}`,
  removeItem: (n) => `Remove item ${n}`,
  sizeOf: (name) => `Size of ${name}`,
  settingsFor: (name) => `Settings for ${name}`,
  widgetLabel: (name, size, row, col) => `${name}, ${size}, row ${row}, column ${col}`,
  shortcutsEverywhere: 'Everywhere',
  shortcutSearch: 'Focus the search field',
  shortcutEdit: 'Turn customizing on and off',
  shortcutHelp: 'This overview',
  shortcutClose: 'Close',
  shortcutsEditing: 'While customizing, with a widget selected',
  shortcutNext: 'Next widget',
  shortcutMove: 'Move widget',
  shortcutRemove: 'Remove widget',
  keyDelete: 'Delete',
};

export const MESSAGES: Record<Lang, Messages> = { de, en };

/** Core texts in the current language. */
export function t(): Messages {
  return MESSAGES[lang()];
}
