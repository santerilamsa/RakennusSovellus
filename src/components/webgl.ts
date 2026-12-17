/**
 * Kevyt WebGL-tuen tarkistus. `create` on injektoitavissa testejä varten.
 * Testikonteksti vapautetaan heti, koska selain sallii vain ~16 samanaikaista WebGL-kontekstia.
 */
export function canWebGL(create: () => HTMLCanvasElement = () => document.createElement('canvas')): boolean {
  try {
    const canvas = create();
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension?.('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
