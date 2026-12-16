import { describe, expect, it } from 'vitest';
import { widgets } from '../core/registry';
import { detectLang, LANGS, resolveLang, type Localized } from './index';
import { MESSAGES } from './messages';

describe('Sprache', () => {
  it('folgt dem Browser, sonst Englisch', () => {
    expect(detectLang(['de-DE', 'en-US'])).toBe('de');
    expect(detectLang(['fr-FR', 'en-GB'])).toBe('en');
    expect(detectLang(['fr-FR'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });

  it('eine feste Wahl hat Vorrang', () => {
    expect(resolveLang('en', ['de-DE'])).toBe('en');
    expect(resolveLang('auto', ['de-DE'])).toBe('de');
  });
});

describe('Übersetzungen', () => {
  it('der Kern hat in jeder Sprache jeden Text', () => {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(MESSAGES[lang])) {
        const sample = typeof value === 'function' ? value('X', 'SM', 1, 1) : value;
        expect(sample, `${lang}.${key}`).not.toBe('');
      }
    }
  });

  it('jedes Widget hat seine Texte in jeder Sprache', () => {
    const filled = (localized: Localized | undefined, where: string) => {
      if (!localized) return;
      for (const lang of LANGS) expect(localized[lang]?.trim(), `${where} (${lang})`).toBeTruthy();
    };
    for (const widget of widgets.values()) {
      filled(widget.name, `${widget.id}.name`);
      filled(widget.description, `${widget.id}.description`);
      for (const setting of widget.settings ?? []) {
        filled(setting.label, `${widget.id}.${setting.key}.label`);
        filled(setting.hint, `${widget.id}.${setting.key}.hint`);
        if (setting.type === 'text') filled(setting.placeholder, `${widget.id}.${setting.key}.placeholder`);
        if (setting.type === 'select') setting.options.forEach((o) => filled(o.label, `${widget.id}.${setting.key}.${o.value}`));
      }
    }
  });
});
