import type { Category, ProjectModel } from './core/types';

// Ohjekatalogin data ja suodatuslogiikka (ei React-riippuvuuksia, testattavissa).

export interface CategoryInfo {
  id: Category;
  label: string;
  /** URL-tunniste (?kategoria=...). */
  slug: string;
  /** Lapun ja pillerin korostusväri. */
  color: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'furniture', label: 'Huonekalut', slug: 'huonekalut', color: '#8a5a2b' },
  { id: 'workshop', label: 'Työpaja', slug: 'tyopaja', color: '#b4532a' },
  { id: 'storage', label: 'Säilytys', slug: 'sailytys', color: '#36698a' },
  { id: 'outdoor', label: 'Piha', slug: 'piha', color: '#55732b' },
  { id: 'garden', label: 'Puutarha', slug: 'puutarha', color: '#b07a12' },
  { id: 'kids', label: 'Lapset', slug: 'lapset', color: '#86479a' },
];

export const categoryInfo = (id: Category): CategoryInfo =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const categoryBySlug = (slug: string | null): Category | null =>
  CATEGORIES.find((c) => c.slug === slug)?.id ?? null;

/** Ohje, jota ei ole vielä mallinnettu. Näytetään himmennettynä "Tulossa"-korttina. */
export interface UpcomingPlan {
  id: string;
  name: string;
  category: Category;
  /** Mitä käyttäjä tulee säätämään, pienellä. */
  adjusts: string[];
}

export const UPCOMING_PLANS: UpcomingPlan[] = [
  { id: 'workbench', name: 'Työpenkki', category: 'workshop', adjusts: ['pituus', 'syvyys', 'korkeus'] },
  { id: 'wall-shelf', name: 'Seinähylly', category: 'storage', adjusts: ['leveys', 'hyllyväli', 'tasot'] },
  { id: 'planter', name: 'Kasvatuslaatikko', category: 'garden', adjusts: ['pituus', 'leveys', 'korkeus'] },
  { id: 'outdoor-bench', name: 'Ulkopenkki', category: 'outdoor', adjusts: ['pituus', 'istuinkorkeus'] },
  { id: 'outdoor-chair', name: 'Ulkotuoli', category: 'outdoor', adjusts: ['istuinleveys', 'istuinkorkeus'] },
  { id: 'kids-chair', name: 'Lasten tuoli', category: 'kids', adjusts: ['istuinkorkeus', 'leveys'] },
  { id: 'lumber-rack', name: 'Lautateline', category: 'storage', adjusts: ['korkeus', 'varret', 'tasot'] },
  { id: 'drawers', name: 'Laatikosto', category: 'storage', adjusts: ['aukon koko', 'laatikot'] },
];

export type CatalogEntry =
  | { kind: 'model'; id: string; name: string; category: Category; adjusts: string[]; model: ProjectModel }
  | { kind: 'upcoming'; id: string; name: string; category: Category; adjusts: string[] };

const MAX_ADJUSTS = 3;

/** "Säädät"-rivin sanat mallin parametreista: enintään kolme, loput "+N". */
export function adjustLabels(model: ProjectModel, locale = 'fi-FI'): string[] {
  const labels = model.params.map((p) => p.label.toLocaleLowerCase(locale));
  if (labels.length <= MAX_ADJUSTS) return labels;
  return [...labels.slice(0, MAX_ADJUSTS), `+${labels.length - MAX_ADJUSTS}`];
}

/** Valmiit mallit ensin, sitten tulossa olevat. */
export function catalogEntries(
  models: ProjectModel[],
  upcoming: UpcomingPlan[] = UPCOMING_PLANS,
  locale = 'fi-FI',
): CatalogEntry[] {
  return [
    ...models.map(
      (m): CatalogEntry => ({
        kind: 'model',
        id: m.id,
        name: m.name,
        category: m.category,
        adjusts: adjustLabels(m, locale),
        model: m,
      }),
    ),
    ...upcoming
      .filter((u) => !models.some((m) => m.id === u.id))
      .map((u): CatalogEntry => ({ kind: 'upcoming', ...u })),
  ];
}

/** null = kaikki. */
export function filterEntries(entries: CatalogEntry[], category: Category | null): CatalogEntry[] {
  return category === null ? entries : entries.filter((e) => e.category === category);
}

/** Lukumäärät suodatinpillereihin: `all` + jokainen kategoria (myös nollat). */
export function categoryCounts(entries: CatalogEntry[]): Record<Category | 'all', number> {
  const counts = { all: entries.length } as Record<Category | 'all', number>;
  for (const c of CATEGORIES) counts[c.id] = 0;
  for (const e of entries) counts[e.category] += 1;
  return counts;
}
