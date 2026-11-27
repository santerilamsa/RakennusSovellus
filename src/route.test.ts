import { describe, expect, it } from 'vitest';
import type { ProjectModel } from './core/types';
import { tableModel } from './models/table';
import { parseRoute, routeHref, routeQuery, type Route } from './route';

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

describe('parseRoute', () => {
  it('tyhjä URL → katalogi ilman suodatinta', () => {
    expect(parseRoute('', models)).toEqual({ view: 'catalog', category: null });
  });
  it('kategoria-suodatin URL:sta', () => {
    expect(parseRoute('?kategoria=sailytys', models)).toEqual({ view: 'catalog', category: 'storage' });
    expect(parseRoute('?kategoria=tuntematon', models)).toEqual({ view: 'catalog', category: null });
  });
  it('malli → ohjesivu mittoineen', () => {
    const r = parseRoute('?malli=testi&a=720', models);
    expect(r.view).toBe('plan');
    if (r.view === 'plan') {
      expect(r.model.id).toBe('testi');
      expect(r.values).toEqual({ a: 720 });
    }
  });
  it('vanha jaettu linkki avaa pöydän mittoineen', () => {
    const r = parseRoute('?malli=table&length=2000&width=900&shelf=1', models);
    expect(r.view).toBe('plan');
    if (r.view === 'plan') {
      expect(r.model).toBe(tableModel);
      expect(r.values).toMatchObject({ length: 2000, width: 900, height: 750, shelf: 1 });
    }
  });
  it('tuntematon malli → katalogi', () => {
    expect(parseRoute('?malli=xyz', models)).toEqual({ view: 'catalog', category: null });
  });
});

describe('routeQuery ja routeHref', () => {
  it('katalogi ilman suodatinta on pelkkä polku', () => {
    const r: Route = { view: 'catalog', category: null };
    expect(routeQuery(r)).toBe('');
    expect(routeHref(r, '/')).toBe('/');
  });
  it('suodatin ja ohjesivu ovat luettavissa takaisin', () => {
    const cat: Route = { view: 'catalog', category: 'kids' };
    expect(routeHref(cat, '/app/')).toBe('/app/?kategoria=lapset');
    expect(parseRoute('?' + routeQuery(cat), models)).toEqual(cat);

    const plan: Route = { view: 'plan', model, values: { a: 300 } };
    expect(routeQuery(plan)).toBe('malli=testi&a=300');
    expect(parseRoute('?' + routeQuery(plan), models)).toEqual(plan);
  });
});
