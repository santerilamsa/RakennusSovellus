import { createContext, useContext } from 'react';
import type { ShoppingLabels } from '../core/shoppingList';
import { en } from './en';
import { fi } from './fi';
import { formatters, interpolate, type Formatters, type Lang } from './lang';
import type { Messages } from './messages';

export { LANGS, formatters, initialLang, interpolate, isLang, langFromBrowser, saveLang } from './lang';
export type { Formatters, Lang } from './lang';
export type { Messages } from './messages';

export const MESSAGES: Record<Lang, Messages> = { fi, en };

/** Kaikki, mitä komponentti tarvitsee kielestä. */
export interface I18n {
  lang: Lang;
  /** Käännökset: `m.plan.tabs.steps`. */
  m: Messages;
  /** Täyttää {paikat}: `t(m.steps.counter, { n: 2, total: 5 })`. Luvut muotoillaan kielen mukaan. */
  t: (template: string, vars?: Record<string, string | number>) => string;
  fmt: Formatters;
  fastenerName: (id: string) => string;
  toolName: (id: string) => string;
  /** "12 kpl" / "12 pcs" */
  pcs: (n: number) => string;
  /** Ostoslistan rivien nimet tällä kielellä (buildShoppingList). */
  shoppingLabels: ShoppingLabels;
}

const bundles = new Map<Lang, I18n>();

/** Kielen käännöspaketti ilman Reactia (esim. etusivu, testit). */
export function getI18n(lang: Lang): I18n {
  const hit = bundles.get(lang);
  if (hit) return hit;
  const m = MESSAGES[lang];
  const fmt = formatters(lang);
  const t = (template: string, vars?: Record<string, string | number>) => interpolate(template, vars, lang);
  const bundle: I18n = {
    lang,
    m,
    t,
    fmt,
    fastenerName: (id) => (m.fasteners as Record<string, string>)[id] ?? id,
    toolName: (id) => (m.toolNames as Record<string, string>)[id] ?? id,
    pcs: (n) => t(n === 1 ? m.pcsOne : m.pcs, { n }),
    shoppingLabels: {
      lumber: (profileLabel, stockLength) => `${profileLabel} × ${fmt.m1(stockLength)}`,
      fastenerName: (id, fallback) => (m.fasteners as Record<string, string>)[id] ?? fallback,
      pack: (name, n) => t(m.shopping.pack, { name, n }),
    },
  };
  bundles.set(lang, bundle);
  return bundle;
}

export interface I18nContextValue {
  i18n: I18n;
  setLang: (lang: Lang) => void;
}

export const I18nContext = createContext<I18nContextValue>({ i18n: getI18n('fi'), setLang: () => {} });

/** Nykyisen kielen käännökset ja muotoilijat. Ilman provideria suomi. */
export function useT(): I18n {
  return useContext(I18nContext).i18n;
}

/** Kielen vaihto (kielivalitsin). */
export function useSetLang(): (lang: Lang) => void {
  return useContext(I18nContext).setLang;
}
