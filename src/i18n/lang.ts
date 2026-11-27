// Kielet, kielen tunnistus ja tallennus sekä kielen mukainen lukujen muotoilu.
// Ei React-riippuvuuksia: mallit (src/models) ja core voivat käyttää tätä.

export type Lang = 'fi' | 'en';

export const LANGS: Lang[] = ['fi', 'en'];

export const LOCALES: Record<Lang, string> = { fi: 'fi-FI', en: 'en-US' };

export const isLang = (v: unknown): v is Lang => v === 'fi' || v === 'en';

const STORAGE_KEY = 'rakennusapp.lang';

/** Tallennettu kieli, muuten selaimen kieli: suomi, jos selain on suomeksi (tai kieli ei selviä), muuten englanti. */
export function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // localStorage estetty (yksityinen tila tms.): käytetään selaimen kieltä.
  }
  return langFromBrowser(typeof navigator === 'undefined' ? undefined : navigator.language);
}

export function langFromBrowser(language: string | undefined): Lang {
  if (!language) return 'fi';
  return language.toLowerCase().startsWith('fi') ? 'fi' : 'en';
}

export function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Tallennus ei onnistu: valinta pysyy voimassa tämän käynnin ajan.
  }
}

/** Kielen mukaiset muotoilijat. Mitat aina millimetreinä, hinnat euroina. */
export interface Formatters {
  /** Luku enintään yhdellä desimaalilla: fi 1 600 / 48,5, en 1,600 / 48.5. */
  num(v: number): string;
  /** "1 600 mm" / "1,600 mm" */
  mm(v: number): string;
  /** Metrit enintään yhdellä desimaalilla: 3600 → "3,6 m". */
  m(mm: number): string;
  /** Metrit aina yhdellä desimaalilla: 3000 → "3,0 m" (myyntipituudet). */
  m1(mm: number): string;
  /** fi 101,78 €, en €101.78 */
  eur(v: number): string;
}

const cache = new Map<Lang, Formatters>();

export function formatters(lang: Lang): Formatters {
  const hit = cache.get(lang);
  if (hit) return hit;
  const locale = LOCALES[lang];
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const nf1 = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const eur = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  // Pyöristys yhteen desimaaliin ennen muotoilua (puolikkaat ylöspäin kuten Math.round).
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const f: Formatters = {
    num: (v) => nf.format(r1(v)),
    mm: (v) => `${nf.format(r1(v))} mm`,
    m: (mm) => `${nf.format(r1(mm / 1000))} m`,
    m1: (mm) => `${nf1.format(r1(mm / 1000))} m`,
    eur: (v) => eur.format(v),
  };
  cache.set(lang, f);
  return f;
}

/** Korvaa {avain}-paikat. Luvut muotoillaan kielen mukaan. */
export function interpolate(template: string, vars: Record<string, string | number> = {}, lang: Lang = 'fi'): string {
  const f = formatters(lang);
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const v = vars[key];
    if (v === undefined) return whole;
    return typeof v === 'number' ? f.num(v) : v;
  });
}
