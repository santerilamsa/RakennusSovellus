import { describe, expect, it } from 'vitest';
import { canWebGL } from './webgl';

const fake = (ok: (type: string) => boolean) => () =>
  ({ getContext: (type: string) => (ok(type) ? {} : null) }) as unknown as HTMLCanvasElement;

describe('canWebGL', () => {
  it('true kun webgl2 toimii', () => {
    expect(canWebGL(fake((t) => t === 'webgl2'))).toBe(true);
  });
  it('true kun vain webgl toimii', () => {
    expect(canWebGL(fake((t) => t === 'webgl'))).toBe(true);
  });
  it('false kun konteksti on null', () => {
    expect(canWebGL(fake(() => false))).toBe(false);
  });
  it('vapauttaa testikontekstin', () => {
    let lost = false;
    const gl = { getExtension: (n: string) => (n === 'WEBGL_lose_context' ? { loseContext: () => (lost = true) } : null) };
    const create = () => ({ getContext: () => gl }) as unknown as HTMLCanvasElement;
    expect(canWebGL(create)).toBe(true);
    expect(lost).toBe(true);
  });
  it('false kun luonti heittää', () => {
    expect(
      canWebGL(() => {
        throw new Error('x');
      }),
    ).toBe(false);
  });
});
