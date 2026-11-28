import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearReloadFlag, reloadOnce } from './reloadOnce';

describe('reloadOnce', () => {
  let store: Map<string, string>;
  let reload: ReturnType<typeof vi.fn>;
  let online: boolean;

  beforeEach(() => {
    store = new Map();
    reload = vi.fn();
    online = true;
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    vi.stubGlobal('navigator', {
      get onLine() {
        return online;
      },
    });
    vi.stubGlobal('window', { location: { reload } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lataa sivun uudelleen vain kerran', () => {
    expect(reloadOnce()).toBe(true);
    expect(reloadOnce()).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('sallii uuden yrityksen, kun lippu on nollattu', () => {
    reloadOnce();
    clearReloadFlag();
    expect(reloadOnce()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('ei lataa uudelleen ilman verkkoa', () => {
    online = false;
    expect(reloadOnce()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('ei kaadu, jos sessionStorage ei ole käytettävissä', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('estetty');
      },
    });
    expect(reloadOnce()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
