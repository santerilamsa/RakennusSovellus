import { describe, expect, it } from 'vitest';
import {
  adjustLabels,
  CATEGORIES,
  categoryBySlug,
  categoryCounts,
  catalogEntries,
  filterEntries,
  UPCOMING_PLANS,
  type UpcomingPlan,
} from './catalog';
import type { ProjectModel } from './core/types';
import { MODELS } from './models';

const model = (id: string, category: ProjectModel['category'], labels: string[]): ProjectModel => ({
  id,
  name: id,
  description: '',
  difficulty: 1,
  category,
  params: labels.map((label, i) => ({ id: `p${i}`, label, unit: 'mm', min: 0, max: 10, step: 1, default: 5 })),
  build: () => ({ parts: [], fasteners: [], toolIds: [], steps: [], overall: { width: 0, height: 0, depth: 0 } }),
});

const upcoming: UpcomingPlan[] = [
  { id: 'u1', name: 'U1', category: 'garden', adjusts: ['pituus'] },
  { id: 'u2', name: 'U2', category: 'kids', adjusts: ['korkeus'] },
  { id: 'a', name: 'Sama id', category: 'kids', adjusts: [] },
];

describe('adjustLabels', () => {
  it('pienentää parametrien nimet', () => {
    expect(adjustLabels(model('a', 'workshop', ['Pituus', 'Leveys', 'Korkeus']))).toEqual([
      'pituus',
      'leveys',
      'korkeus',
    ]);
  });
  it('näyttää enintään kolme ja loput lukuna', () => {
    expect(adjustLabels(model('a', 'workshop', ['A', 'B', 'C', 'D', 'E']))).toEqual(['a', 'b', 'c', '+2']);
  });
});

describe('catalogEntries', () => {
  const entries = catalogEntries([model('a', 'workshop', ['Pituus']), model('b', 'outdoor', [])], upcoming);

  it('listaa mallit ensin ja sitten tulossa-ohjeet', () => {
    expect(entries.map((e) => `${e.kind}:${e.id}`)).toEqual(['model:a', 'model:b', 'upcoming:u1', 'upcoming:u2']);
  });
  it('jättää pois tulossa-ohjeen, joka on jo valmis malli', () => {
    expect(entries.filter((e) => e.id === 'a')).toHaveLength(1);
  });
});

describe('filterEntries ja categoryCounts', () => {
  const entries = catalogEntries([model('a', 'workshop', []), model('b', 'outdoor', [])], upcoming);

  it('null näyttää kaikki', () => {
    expect(filterEntries(entries, null)).toHaveLength(4);
  });
  it('suodattaa kategorian mukaan', () => {
    expect(filterEntries(entries, 'kids').map((e) => e.id)).toEqual(['u2']);
    expect(filterEntries(entries, 'storage')).toEqual([]);
  });
  it('laskee määrät jokaiselle kategorialle, myös nollat', () => {
    expect(categoryCounts(entries)).toEqual({ all: 4, furniture: 0, workshop: 1, storage: 0, outdoor: 1, garden: 1, kids: 1 });
  });
  it('kategorioiden määrät summautuvat kaikkiin', () => {
    const c = categoryCounts(catalogEntries(MODELS));
    expect(CATEGORIES.reduce((s, k) => s + c[k.id], 0)).toBe(c.all);
  });
});

describe('katalogin data', () => {
  it('kategorioiden slugit ja värit ovat yksilöllisiä', () => {
    expect(new Set(CATEGORIES.map((c) => c.slug)).size).toBe(CATEGORIES.length);
    expect(new Set(CATEGORIES.map((c) => c.color)).size).toBe(CATEGORIES.length);
  });
  it('categoryBySlug', () => {
    expect(categoryBySlug('piha')).toBe('outdoor');
    expect(categoryBySlug('xyz')).toBeNull();
    expect(categoryBySlug(null)).toBeNull();
  });
  it('tulossa-listassa ei ole kärryjä ja id:t ovat yksilöllisiä', () => {
    expect(UPCOMING_PLANS.some((u) => /kärry/i.test(u.name))).toBe(false);
    expect(new Set(UPCOMING_PLANS.map((u) => u.id)).size).toBe(UPCOMING_PLANS.length);
  });
  it('puutarhakategoriassa on neljä valmista ohjetta eikä kasvatuslaatikko ole enää tulossa', () => {
    expect(MODELS.filter((m) => m.category === 'garden').map((m) => m.id).sort()).toEqual([
      'compost-bin',
      'plant-stand',
      'planter',
      'trellis',
    ]);
    expect(UPCOMING_PLANS.some((u) => u.id === 'planter')).toBe(false);
    const entries = catalogEntries(MODELS);
    expect(filterEntries(entries, 'garden').every((e) => e.kind === 'model')).toBe(true);
  });
  it('lapsikategoriassa on neljä valmista ohjetta eikä lasten tuoli ole enää tulossa', () => {
    expect(MODELS.filter((m) => m.category === 'kids').map((m) => m.id).sort()).toEqual([
      'kids-chair',
      'kids-table',
      'sandbox',
      'toy-box',
    ]);
    expect(UPCOMING_PLANS.some((u) => u.id === 'kids-chair')).toBe(false);
    const entries = filterEntries(catalogEntries(MODELS), 'kids');
    expect(entries).toHaveLength(4);
    expect(entries.every((e) => e.kind === 'model')).toBe(true);
  });
  it('huonekaluissa on viisi valmista ohjetta ja ne näkyvät katalogin suodattimessa', () => {
    const ids = MODELS.filter((m) => m.category === 'furniture').map((m) => m.id);
    expect(ids.sort()).toEqual(['chair', 'coffee-table', 'entry-bench', 'nightstand', 'tv-stand']);
    const entries = filterEntries(catalogEntries(MODELS), 'furniture');
    expect(entries).toHaveLength(5);
    expect(entries.every((e) => e.kind === 'model')).toBe(true);
    for (const id of ['nightstand', 'tv-stand', 'entry-bench']) expect(UPCOMING_PLANS.some((u) => u.id === id)).toBe(false);
  });
  it('pihassa on uudet mallit ja ulkopenkki ei ole enää tulossa', () => {
    const ids = MODELS.filter((m) => m.category === 'outdoor').map((m) => m.id);
    for (const id of ['outdoor-bench', 'firewood-rack', 'bird-feeder']) {
      expect(ids).toContain(id);
      expect(UPCOMING_PLANS.some((u) => u.id === id)).toBe(false);
    }
    const entries = filterEntries(catalogEntries(MODELS), 'outdoor');
    expect(entries.every((e) => e.kind === 'model')).toBe(true);
  });
  it('jokaisella mallilla on tunnettu kategoria', () => {
    for (const m of MODELS) expect(CATEGORIES.map((c) => c.id)).toContain(m.category);
  });
});
