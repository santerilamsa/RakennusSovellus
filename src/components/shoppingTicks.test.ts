import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShoppingLine } from '../core/types';
import { isTicked, loadTicks, saveTicks, toggleTick } from './shoppingTicks';

const line = (itemId: string, quantity: number, label = itemId): ShoppingLine => ({
  kind: 'lumber',
  itemId,
  label,
  quantity,
  unitPrice: 1,
  total: quantity,
});

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('ostoslistan rastit', () => {
  it('rasti lisätään ja poistetaan', () => {
    const ticked = toggleTick({}, line('a', 2));
    expect(isTicked(ticked, line('a', 2))).toBe(true);
    expect(toggleTick(ticked, line('a', 2))).toEqual({});
  });

  it('rasti ei päde, kun määrä tai tuote muuttuu', () => {
    const ticked = toggleTick({}, line('48x98@3600', 2));
    expect(isTicked(ticked, line('48x98@3600', 3))).toBe(false);
    expect(isTicked(ticked, line('48x98@4200', 2))).toBe(false);
    expect(isTicked(ticked, { ...line('48x98@3600', 2), kind: 'fastener' })).toBe(false);
  });

  it('rasti ei riipu rivin nimestä (kieli)', () => {
    const ticked = toggleTick({}, line('a', 1, 'Puuruuvi'));
    expect(isTicked(ticked, line('a', 1, 'Wood screw'))).toBe(true);
  });

  it('säilyy localStoragessa ohjeittain ja tyhjennys poistaa', () => {
    vi.stubGlobal('window', { localStorage: fakeStorage() });
    const ticked = toggleTick({}, line('a', 2));
    saveTicks('table', ticked);
    expect(loadTicks('table')).toEqual(ticked);
    expect(loadTicks('chair')).toEqual({});
    saveTicks('table', {});
    expect(loadTicks('table')).toEqual({});
  });

  it('rikkinäinen sisältö ohitetaan', () => {
    const storage = fakeStorage();
    vi.stubGlobal('window', { localStorage: storage });
    for (const raw of ['{rikki', 'null', '[1]', '"x"']) {
      storage.setItem('rakennusapp.ostokset.table', raw);
      expect(loadTicks('table')).toEqual({});
    }
    storage.setItem('rakennusapp.ostokset.table', '{"lumber:a":2,"lumber:b":"x"}');
    expect(loadTicks('table')).toEqual({ 'lumber:a': 2 });
  });

  it('estetty localStorage ei kaada, ja rastit säilyvät muistissa', () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new Error('SecurityError');
      },
    });
    expect(loadTicks('bench')).toEqual({});
    const ticked = toggleTick({}, line('a', 1));
    expect(() => saveTicks('bench', ticked)).not.toThrow();
    expect(loadTicks('bench')).toEqual(ticked);
  });
});
