import { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { BuildResult } from '../core/types';

// Katalogin 3D-pikkukuvat. Kaikki kuvat piirretään YHDELLÄ jaetulla WebGL-rendererillä
// data URL -kuviksi, koska selain sallii vain ~16 samanaikaista WebGL-kontekstia.
// Renderer vapautetaan, kun jono tyhjenee, jotta ohjesivun 3D-näkymä saa kontekstinsa.

const MM = 0.001;
const WIDTH = 560;
const HEIGHT = 420;
const WOOD_COLORS = ['#c9955c', '#d6a76f', '#bd8850', '#dcb27e', '#c49058'];
const EDGE_COLOR = '#5b3d21';
const VIEW_DIR = new THREE.Vector3(0.9, 0.75, 1.6).normalize();

/** Välimuistin koko: vanhimmat käyttämättömät kuvat poistetaan tämän yli. */
export const MAX_CACHED = 120;

const cache = new Map<string, string | null>();
const listeners = new Map<string, Set<() => void>>();
const queue: { key: string; build: () => BuildResult }[] = [];
let renderer: THREE.WebGLRenderer | null = null;
let scheduled = false;

function getRenderer(): THREE.WebGLRenderer {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(WIDTH, HEIGHT, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  return renderer;
}

function releaseRenderer() {
  if (!renderer) return;
  renderer.dispose();
  renderer.forceContextLoss();
  renderer = null;
}

/** Piirtää rakennelman oletuskulmasta ja palauttaa PNG-data URL:n. */
function renderResult(result: BuildResult): string {
  const r = getRenderer();
  const scene = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];

  let maxX = 0;
  let maxY = 0;
  let maxZ = 0;
  result.parts.forEach((part, i) => {
    const material = new THREE.MeshStandardMaterial({
      color: WOOD_COLORS[i % WOOD_COLORS.length],
      roughness: 0.75,
      metalness: 0,
    });
    disposables.push(material);
    for (const b of part.placements) {
      const geo = new THREE.BoxGeometry(b.sx * MM, b.sy * MM, b.sz * MM);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(b.x * MM, b.y * MM, b.z * MM);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const edgesGeo = new THREE.EdgesGeometry(geo, 15);
      const edgeMat = new THREE.LineBasicMaterial({ color: EDGE_COLOR, transparent: true, opacity: 0.5 });
      mesh.add(new THREE.LineSegments(edgesGeo, edgeMat));
      disposables.push(geo, edgesGeo, edgeMat);
      scene.add(mesh);
      maxX = Math.max(maxX, Math.abs(b.x) + b.sx / 2);
      maxY = Math.max(maxY, b.y + b.sy / 2);
      maxZ = Math.max(maxZ, Math.abs(b.z) + b.sz / 2);
    }
  });

  const w = Math.max(maxX * 2, 100) * MM;
  const h = Math.max(maxY, 100) * MM;
  const d = Math.max(maxZ * 2, 100) * MM;
  const radius = 0.5 * Math.hypot(w, h, d);

  scene.add(new THREE.HemisphereLight('#fffaf0', '#b8a585', 0.9));
  const sun = new THREE.DirectionalLight('#ffffff', 1.8);
  sun.position.set(radius * 1.2, radius * 2.4, radius * 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera;
  sc.left = -radius * 1.3;
  sc.right = radius * 1.3;
  sc.top = radius * 1.3;
  sc.bottom = -radius * 1.3;
  sc.near = 0.01;
  sc.far = radius * 8;
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#ffffff', 0.35);
  fill.position.set(-radius * 1.5, radius, -radius);
  scene.add(fill);

  const groundGeo = new THREE.PlaneGeometry(radius * 8, radius * 8);
  const groundMat = new THREE.ShadowMaterial({ color: '#3d2a17', opacity: 0.18 });
  disposables.push(groundGeo, groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(30, WIDTH / HEIGHT, 0.01, 100);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const dist = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.92;
  const target = new THREE.Vector3(0, h / 2, 0);
  camera.position.copy(target).add(VIEW_DIR.clone().multiplyScalar(dist));
  camera.lookAt(target);

  r.render(scene, camera);
  const url = r.domElement.toDataURL('image/png');
  for (const x of disposables) x.dispose();
  return url;
}

/**
 * Pitää välimuistin enintään `max` kuvassa poistamalla vanhimmat kuvat, joita mikään
 * näkymä ei juuri nyt käytä (rakennustila tekee uudet kuvat jokaisella mittamuutoksella).
 */
export function pruneCache(
  entries: Map<string, unknown>,
  inUse: (key: string) => boolean,
  max = MAX_CACHED,
): void {
  for (const key of [...entries.keys()]) {
    if (entries.size <= max) return;
    if (!inUse(key)) entries.delete(key);
  }
}

const inUse = (key: string) => (listeners.get(key)?.size ?? 0) > 0;

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

function processQueue() {
  scheduled = false;
  const job = queue.shift();
  if (job) {
    let url: string | null = null;
    try {
      url = renderResult(job.build());
    } catch (err) {
      console.warn('Pikkukuvan piirto epäonnistui', err);
    }
    cache.set(job.key, url);
    notify(job.key);
    pruneCache(cache, inUse);
  }
  if (queue.length > 0) schedule();
  else releaseRenderer();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  // Yksi kuva kerrallaan, jotta sivu pysyy responsiivisena.
  window.setTimeout(processQueue, 0);
}

/**
 * Pikkukuva data URL:na. `undefined` = piirretään, `null` = ei onnistunut (esim. ei WebGL:ää).
 * `key` tunnistaa kuvan välimuistissa (esim. mallin id oletusmitoilla).
 */
export function useThumbnail(key: string, build: () => BuildResult): string | null | undefined {
  const [, force] = useState(0);

  useEffect(() => {
    const fn = () => force((n) => n + 1);
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(fn);
    if (!cache.has(key) && !queue.some((j) => j.key === key)) {
      queue.push({ key, build });
      schedule();
    }
    return () => {
      set.delete(fn);
      if (set.size === 0) listeners.delete(key);
    };
    // build on vakio per key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return cache.get(key);
}
