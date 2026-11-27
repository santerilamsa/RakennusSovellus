import { describe, expect, it } from 'vitest';
import type { ProjectModel } from './core/types';
import { clampParam, readUrlState, toQueryString } from './urlState';

const model: ProjectModel = {
  id: 'testi',
  name: 'Testi',
  description: '',
  difficulty: 1,
  category: 'workshop',
  params: [
    { id: 'a', label: 'A', unit: 'mm', min: 100, max: 1000, step: 10, default: 500 },
    { id: 'n', label: 'N', unit: 'kpl', min: 1, max: 5, step: 1, default: 2 },
  ],
  build: () => ({ parts: [], fasteners: [], toolIds: [], steps: [], overall: { width: 0, height: 0, depth: 0 } }),
};
const other: ProjectModel = { ...model, id: 'toinen' };

describe('clampParam', () => {
  const p = model.params[0];
  it('rajaa min/max-väliin', () => {
    expect(clampParam(p, 5)).toBe(100);
    expect(clampParam(p, 99999)).toBe(1000);
  });
  it('pyöristää askeleeseen', () => {
    expect(clampParam(p, 434)).toBe(430);
    expect(clampParam(p, 436)).toBe(440);
  });
  it('palauttaa oletuksen virheelliselle arvolle', () => {
    expect(clampParam(p, NaN)).toBe(500);
  });
});

describe('readUrlState', () => {
  it('käyttää oletuksia tyhjällä URL:lla', () => {
    const s = readUrlState('', [model, other]);
    expect(s.model.id).toBe('testi');
    expect(s.values).toEqual({ a: 500, n: 2 });
  });
  it('lukee mallin ja rajaa arvot', () => {
    const s = readUrlState('?malli=toinen&a=5000&n=abc', [model, other]);
    expect(s.model.id).toBe('toinen');
    expect(s.values).toEqual({ a: 1000, n: 2 });
  });
  it('tuntematon malli → ensimmäinen', () => {
    expect(readUrlState('?malli=xyz', [model, other]).model.id).toBe('testi');
  });
});

describe('toQueryString', () => {
  it('jättää oletusarvot pois ja on luettavissa takaisin', () => {
    const qs = toQueryString(model, { a: 720, n: 2 });
    expect(qs).toBe('malli=testi&a=720');
    expect(readUrlState('?' + qs, [model]).values).toEqual({ a: 720, n: 2 });
  });
});
