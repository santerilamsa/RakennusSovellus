import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from './en';
import { fi } from './fi';
import { formatters, getI18n, initialLang, interpolate, langFromBrowser, saveLang } from '.';
import { CATEGORIES, UPCOMING_PLANS } from '../catalog';
import { FASTENERS, TOOLS } from '../core/materials';

/** Kaikki avainpolut, esim. "plan.tabs.steps". Taulukot lasketaan lehdiksi. */
const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('käännökset', () => {
  it('englannissa on samat avaimet kuin suomessa', () => {
    expect(keys(en).sort()).toEqual(keys(fi).sort());
  });

  it('kaikilla kategorioilla, tulossa-korteilla, kiinnikkeillä ja työkaluilla on käännös', () => {
    for (const m of [fi, en]) {
      for (const c of CATEGORIES) expect(m.categories[c.id].label).toBeTruthy();
      for (const u of UPCOMING_PLANS) expect((m.upcoming as Record<string, unknown>)[u.id]).toBeTruthy();
      for (const f of FASTENERS) expect((m.fasteners as Record<string, string>)[f.id]).toBeTruthy();
      for (const t of TOOLS) expect((m.toolNames as Record<string, string>)[t.id]).toBeTruthy();
    }
  });

  it('suomenkieliset nimet vastaavat materials.ts:ää ja catalog.ts:ää', () => {
    for (const f of FASTENERS) expect((fi.fasteners as Record<string, string>)[f.id]).toBe(f.name);
    for (const t of TOOLS) expect((fi.toolNames as Record<string, string>)[t.id]).toBe(t.name);
    for (const c of CATEGORIES) expect(fi.categories[c.id].label).toBe(c.label);
  });

  it('englanninkielisissä teksteissä ei ole ääkkösiä (paitsi kielen nimi)', () => {
    const { lang: _lang, ...rest } = en;
    expect(JSON.stringify(rest)).not.toMatch(/[äöåÄÖÅ]/);
  });
});

describe('muotoilu', () => {
  it('luvut kielen mukaan', () => {
    const f = formatters('fi');
    const e = formatters('en');
    expect(f.mm(1600)).toBe('1 600 mm');
    expect(e.mm(1600)).toBe('1,600 mm');
    expect(f.num(48.25)).toBe('48,3');
    expect(e.num(48.25)).toBe('48.3');
    expect(f.m1(3000)).toBe('3,0 m');
    expect(e.m1(3600)).toBe('3.6 m');
    expect(f.eur(101.78)).toBe('101,78 €');
    expect(e.eur(101.78)).toBe('€101.78');
  });

  it('interpolate täyttää paikat ja muotoilee luvut', () => {
    expect(interpolate('Vaihe {n} / {total}', { n: 2, total: 5 })).toBe('Vaihe 2 / 5');
    expect(interpolate('{len} in total', { len: 1600 }, 'en')).toBe('1,600 in total');
    expect(interpolate('{puuttuu} jää', {})).toBe('{puuttuu} jää');
    expect(getI18n('en').pcs(12)).toBe('12 pcs');
    expect(getI18n('en').pcs(1)).toBe('1 pc');
    expect(getI18n('fi').pcs(1)).toBe('1 kpl');
    expect(getI18n('fi').pcs(1200)).toBe('1 200 kpl');
  });
});

describe('kielen valinta', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('selaimen kieli: suomi → fi, muut → en, tuntematon → fi', () => {
    expect(langFromBrowser('fi-FI')).toBe('fi');
    expect(langFromBrowser('fi')).toBe('fi');
    expect(langFromBrowser('en-US')).toBe('en');
    expect(langFromBrowser('sv-FI')).toBe('en');
    expect(langFromBrowser(undefined)).toBe('fi');
  });

  it('tallennettu kieli voittaa selaimen kielen', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    });
    vi.stubGlobal('navigator', { language: 'fi-FI' });
    expect(initialLang()).toBe('fi');
    saveLang('en');
    expect(initialLang()).toBe('en');
  });

  it('estetty localStorage ei kaada sovellusta', () => {
    const boom = () => {
      throw new Error('SecurityError');
    };
    vi.stubGlobal('window', { localStorage: { getItem: boom, setItem: boom } });
    vi.stubGlobal('navigator', { language: 'en-GB' });
    expect(initialLang()).toBe('en');
    expect(() => saveLang('fi')).not.toThrow();
  });
});
