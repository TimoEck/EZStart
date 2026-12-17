import { describe, expect, it } from 'vitest';
import { widgets } from '../core/registry';
import { detectLang, LANGS, type Localized, resolveLang } from './index';
import { MESSAGES } from './messages';

describe('language', () => {
  it('follows the browser, otherwise English', () => {
    expect(detectLang(['de-DE', 'en-US'])).toBe('de');
    expect(detectLang(['fr-FR', 'en-GB'])).toBe('en');
    expect(detectLang(['fr-FR'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });

  it('a fixed choice wins', () => {
    expect(resolveLang('en', ['de-DE'])).toBe('en');
    expect(resolveLang('auto', ['de-DE'])).toBe('de');
  });
});

describe('translations', () => {
  it('the core has every text in every language', () => {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(MESSAGES[lang])) {
        const sample = typeof value === 'function' ? (value as (...args: unknown[]) => string)('X', 'SM', 1, 1) : value;
        expect(sample, `${lang}.${key}`).not.toBe('');
      }
    }
  });

  it('every widget has its texts in every language', () => {
    const filled = (localized: Localized | undefined, where: string) => {
      if (!localized) return;
      for (const lang of LANGS) expect(localized[lang]?.trim(), `${where} (${lang})`).toBeTruthy();
    };
    for (const widget of widgets.values()) {
      filled(widget.name, `${widget.id}.name`);
      filled(widget.description, `${widget.id}.description`);
      if (widget.texts) {
        const keys = Object.keys(widget.texts.de).sort();
        for (const lang of LANGS) {
          const texts = widget.texts[lang];
          expect(Object.keys(texts).sort(), `${widget.id}.texts (${lang})`).toEqual(keys);
          for (const [key, value] of Object.entries(texts)) {
            const sample = typeof value === 'function' ? (value as (...args: unknown[]) => string)('X', 1, 1) : value;
            expect(sample.trim(), `${widget.id}.texts.${key} (${lang})`).toBeTruthy();
          }
        }
      }
      for (const setting of widget.settings ?? []) {
        filled(setting.label, `${widget.id}.${setting.key}.label`);
        filled(setting.hint, `${widget.id}.${setting.key}.hint`);
        if (setting.type === 'text') filled(setting.placeholder, `${widget.id}.${setting.key}.placeholder`);
        if (setting.type === 'select')
          setting.options.forEach((o) => filled(o.label, `${widget.id}.${setting.key}.${o.value}`));
        if (setting.type === 'list') {
          filled(setting.addLabel, `${widget.id}.${setting.key}.addLabel`);
          for (const field of setting.fields) {
            filled(field.label, `${widget.id}.${setting.key}.${field.key}.label`);
            filled(field.placeholder, `${widget.id}.${setting.key}.${field.key}.placeholder`);
          }
        }
      }
    }
  });
});
