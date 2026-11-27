import { describe, expect, it } from 'vitest';
import type { ProjectModel } from './core/types';
import { tableModel } from './models/table';
import { parseRoute, routeHref, type Route } from './route';

const model: ProjectModel = {
  id: 'testi',
  name: 'Testi',
  description: '',
  difficulty: 1,
  category: 'storage',
  params: [{ id: 'a', label: 'A', unit: 'mm', min: 100, max: 1000, step: 10, default: 500 }],
  build: () => ({ parts: [], fasteners: [], toolIds: [], steps: [], overall: { width: 0, height: 0, depth: 0 } }),
};
const models = [model, tableModel];

/** Linkki → reitti, kuten selain sen avaisi. */
const open = (href: string, base = '/') => {
  const u = new URL(href, 'http://x');
  return parseRoute(u.pathname, u.search, models, base);
};

describe('parseRoute', () => {
  it('/ → etusivu', () => {
    expect(parseRoute('/', '', models)).toEqual({ view: 'home' });
  });
  it('/ohjeet → katalogi, suodatin query-parametrista', () => {
    expect(parseRoute('/ohjeet', '', models)).toEqual({ view: 'catalog', category: null });
    expect(parseRoute('/ohjeet/', '?kategoria=sailytys', models)).toEqual({ view: 'catalog', category: 'storage' });
    expect(parseRoute('/ohjeet', '?kategoria=tuntematon', models)).toEqual({ view: 'catalog', category: null });
  });
  it('/ohjeet/<id> → ohjesivu mittoineen', () => {
    const r = parseRoute('/ohjeet/testi', '?a=720', models);
    expect(r).toEqual({ view: 'plan', model, values: { a: 720 } });
  });
  it('vanha jaettu linkki /?malli=table&mitat avaa pöydän mittoineen', () => {
    const r = parseRoute('/', '?malli=table&length=2000&width=900&shelf=1', models);
    expect(r.view).toBe('plan');
    if (r.view === 'plan') {
      expect(r.model).toBe(tableModel);
      expect(r.values).toMatchObject({ length: 2000, width: 900, height: 750, shelf: 1 });
    }
  });
  it('vanha linkki tuntemattomalla mallilla → etusivu', () => {
    expect(parseRoute('/', '?malli=xyz', models)).toEqual({ view: 'home' });
  });
  it('tuntematon malli tai polku → katalogi', () => {
    expect(parseRoute('/ohjeet/xyz', '', models)).toEqual({ view: 'catalog', category: null });
    expect(parseRoute('/jotain/muuta', '', models)).toEqual({ view: 'catalog', category: null });
  });
  it('huomioi base-polun', () => {
    expect(parseRoute('/app/', '', models, '/app/')).toEqual({ view: 'home' });
    expect(parseRoute('/app/ohjeet/table', '', models, '/app/').view).toBe('plan');
  });
});

describe('routeHref', () => {
  it('muodostaa kanoniset polut', () => {
    expect(routeHref({ view: 'home' })).toBe('/');
    expect(routeHref({ view: 'catalog', category: null })).toBe('/ohjeet');
    expect(routeHref({ view: 'catalog', category: 'kids' }, '/app/')).toBe('/app/ohjeet?kategoria=lapset');
    expect(routeHref({ view: 'plan', model, values: { a: 500 } })).toBe('/ohjeet/testi');
    expect(routeHref({ view: 'plan', model, values: { a: 300 } })).toBe('/ohjeet/testi?a=300');
  });
  it('vanha linkki kanonisoituu ja reitit ovat luettavissa takaisin', () => {
    const legacy = open('/?malli=testi&a=300');
    expect(routeHref(legacy)).toBe('/ohjeet/testi?a=300');

    const routes: Route[] = [
      { view: 'home' },
      { view: 'catalog', category: null },
      { view: 'catalog', category: 'garden' },
      { view: 'plan', model, values: { a: 300 } },
    ];
    for (const r of routes) {
      expect(open(routeHref(r))).toEqual(r);
      expect(open(routeHref(r, '/app/'), '/app/')).toEqual(r);
    }
  });
});
