import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Edges, Grid, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Box, BuildResult } from '../core/types';
import { useT, type I18n } from '../i18n';
import './Viewer3D.css';

interface Props {
  result: BuildResult;
  highlightPartIds?: string[];
}

/** Millimetrit → three.js-yksiköt (1 yksikkö = 1 m). */
const MM = 0.001;

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

const WOOD_COLORS = ['#c9955c', '#d6a76f', '#bd8850', '#dcb27e', '#c49058'];
const EDGE_COLOR = '#5b3d21';
const HIGHLIGHT_COLOR = '#f07c1a';
const HIGHLIGHT_EDGE = '#7a3605';
const DIM_COLOR = '#b9a892';
const FLOOR_COLOR = '#e8e2d5';
const DIM_LINE_COLOR = '#2f3b45';

/** Oletuskatselusuunta: edestä oikealta, hieman ylhäältä. */
const DEFAULT_DIR = new THREE.Vector3(0.9, 0.75, 1.6).normalize();

interface Dims {
  w: number;
  h: number;
  d: number;
}

/** Ulkomitat metreinä. Jos overall puuttuu, lasketaan osien sijainneista. */
function sceneDims(result: BuildResult): Dims {
  const { width, height, depth } = result.overall;
  if (width > 0 && height > 0 && depth > 0) {
    return { w: width * MM, h: height * MM, d: depth * MM };
  }
  let maxX = 0;
  let maxY = 0;
  let maxZ = 0;
  for (const part of result.parts) {
    for (const b of part.placements) {
      maxX = Math.max(maxX, Math.abs(b.x) + b.sx / 2);
      maxY = Math.max(maxY, b.y + b.sy / 2);
      maxZ = Math.max(maxZ, Math.abs(b.z) + b.sz / 2);
    }
  }
  return {
    w: Math.max(maxX * 2, 100) * MM,
    h: Math.max(maxY, 100) * MM,
    d: Math.max(maxZ * 2, 100) * MM,
  };
}

export function Viewer3D({ result, highlightPartIds }: Props) {
  const [showDims, setShowDims] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const i18n = useT();
  const { m, t, fmt } = i18n;

  const hasGeometry = result.parts.some((p) => p.placements.length > 0);
  const dims = sceneDims(result);
  const specs = dimensionSpecs(dims, i18n);

  const highlight = useMemo(() => {
    const ids = new Set(highlightPartIds ?? []);
    const active = result.parts.some((p) => ids.has(p.id));
    return { ids, active };
  }, [highlightPartIds, result.parts]);

  if (!hasGeometry) {
    return (
      <div className="viewer3d viewer3d--empty" role="img" aria-label={m.viewer.emptyLabel}>
        <div className="viewer3d__empty">
          <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
            <path
              d="M24 5 41 14.5v19L24 43 7 33.5v-19L24 5Zm0 0v19m0 0 17-9.5M24 24 7 14.5M24 24v19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          <p className="viewer3d__empty-title">{m.viewer.emptyTitle}</p>
          <p className="viewer3d__empty-text">{m.viewer.emptyText}</p>
        </div>
      </div>
    );
  }

  const { width, height, depth } = result.overall;
  const mm = (v: number) => fmt.mm(Math.round(v));
  const ariaLabel = t(m.viewer.aria, { w: mm(width), d: mm(depth), h: mm(height) });

  return (
    <div className="viewer3d" role="img" aria-label={ariaLabel}>
      <Canvas
        className="viewer3d__canvas"
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.01, far: 100, position: [2, 1.5, 3] }}
      >
        <color attach="background" args={[FLOOR_COLOR]} />
        <Lights dims={dims} />
        <Floor dims={dims} />
        <group>
          {result.parts.map((part, i) => {
            const state = !highlight.active ? 'normal' : highlight.ids.has(part.id) ? 'highlight' : 'dim';
            return part.placements.map((box, j) => (
              <PartBox
                key={`${part.id}-${j}`}
                box={box}
                color={WOOD_COLORS[i % WOOD_COLORS.length]}
                state={state}
              />
            ));
          })}
        </group>
        {showDims && (
          <>
            <DimensionLines specs={specs} />
            <LabelProjector specs={specs} labels={labelRefs} />
          </>
        )}
        <CameraRig dims={dims} resetKey={resetKey} />
      </Canvas>

      {showDims && (
        <div className="viewer3d__labels" aria-hidden="true">
          {specs.map((s, i) => (
            <span
              key={s.id}
              ref={(el) => {
                labelRefs.current[i] = el;
              }}
              className="viewer3d__label"
            >
              <span className="viewer3d__label-name">{s.name}</span> {s.text}
            </span>
          ))}
        </div>
      )}

      <div className="viewer3d__toolbar">
        <button
          type="button"
          className="viewer3d__btn"
          aria-pressed={showDims}
          onClick={() => setShowDims((v) => !v)}
        >
          {m.viewer.dims}
        </button>
        <button type="button" className="viewer3d__btn" onClick={() => setResetKey((k) => k + 1)}>
          {m.viewer.center}
        </button>
      </div>
      <p className="viewer3d__hint">{m.viewer.hint}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

type PartState = 'normal' | 'highlight' | 'dim';

function PartBox({ box, color, state }: { box: Box; color: string; state: PartState }) {
  const dim = state === 'dim';
  const hi = state === 'highlight';
  return (
    <mesh
      position={[box.x * MM, box.y * MM, box.z * MM]}
      castShadow={!dim}
      receiveShadow={!dim}
      renderOrder={dim ? 1 : 0}
    >
      <boxGeometry args={[box.sx * MM, box.sy * MM, box.sz * MM]} />
      <meshStandardMaterial
        color={hi ? HIGHLIGHT_COLOR : dim ? DIM_COLOR : color}
        emissive={hi ? '#8a3a00' : '#000000'}
        emissiveIntensity={hi ? 0.35 : 0}
        roughness={0.75}
        metalness={0}
        transparent={dim}
        opacity={dim ? 0.22 : 1}
        depthWrite={!dim}
      />
      <Edges
        threshold={15}
        lineWidth={hi ? 1.6 : 1}
        color={hi ? HIGHLIGHT_EDGE : EDGE_COLOR}
        transparent
        opacity={dim ? 0.18 : 0.55}
        depthWrite={!dim}
      />
    </mesh>
  );
}

function Lights({ dims }: { dims: Dims }) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const r = Math.max(dims.w, dims.h, dims.d);

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;
    const cam = light.shadow.camera;
    const s = r * 1.2;
    cam.left = -s;
    cam.right = s;
    cam.top = s;
    cam.bottom = -s;
    cam.near = 0.01;
    cam.far = r * 8;
    cam.updateProjectionMatrix();
  }, [r]);

  return (
    <>
      <hemisphereLight args={['#fffaf0', '#b8a585', 0.9]} />
      <directionalLight
        ref={lightRef}
        position={[r * 1.2, r * 2.4, r * 1.6]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />
      <directionalLight position={[-r * 1.5, r, -r]} intensity={0.35} />
    </>
  );
}

function Floor({ dims }: { dims: Dims }) {
  const r = Math.max(dims.w, dims.d, dims.h);
  return (
    <group>
      <Grid
        position-y={-0.001}
        args={[10, 10]}
        cellSize={0.1}
        cellThickness={0.6}
        cellColor="#d3cbbb"
        sectionSize={0.5}
        sectionThickness={1}
        sectionColor="#c2b8a4"
        fadeDistance={r * 5}
        fadeStrength={1.5}
        infiniteGrid
      />
      <ContactShadows
        position-y={0}
        scale={r * 3}
        far={Math.max(dims.h, 0.1)}
        blur={2.4}
        opacity={0.45}
        resolution={512}
        color="#3d2a17"
      />
    </group>
  );
}

// ---- Mittaviivat ----------------------------------------------------------

type V3 = [number, number, number];

interface DimSpec {
  id: 'w' | 'd' | 'h';
  name: string;
  text: string;
  a: V3;
  b: V3;
  tick: V3;
  mid: V3;
}

function dimensionSpecs(dims: Dims, { m, fmt }: I18n): DimSpec[] {
  const { w, h, d } = dims;
  const size = Math.max(w, h, d);
  const off = size * 0.08; // etäisyys kappaleesta
  const t = size * 0.025; // päätyviivan puolikas
  const y0 = 0.002;
  const zW = d / 2 + off; // leveys etureunan edessä lattialla
  const xD = w / 2 + off; // syvyys oikean reunan vieressä lattialla
  const xH = -w / 2 - off * 0.7; // korkeus vasemmassa etukulmassa
  const zH = d / 2 + off * 0.7;
  const spec = (id: DimSpec['id'], name: string, lenM: number, a: V3, b: V3, tick: V3): DimSpec => ({
    id,
    name,
    text: fmt.mm(Math.round(lenM / MM)),
    a,
    b,
    tick,
    mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  });
  return [
    spec('w', m.viewer.width, w, [-w / 2, y0, zW], [w / 2, y0, zW], [0, 0, t]),
    spec('d', m.viewer.depth, d, [xD, y0, -d / 2], [xD, y0, d / 2], [t, 0, 0]),
    spec('h', m.viewer.height, h, [xH, 0, zH], [xH, h, zH], [t, 0, 0]),
  ];
}

function DimensionLines({ specs }: { specs: DimSpec[] }) {
  return (
    <group>
      {specs.map(({ id, a, b, tick }) => {
        const ticks = [a, b].map((p): V3[] => [
          [p[0] - tick[0], p[1] - tick[1], p[2] - tick[2]],
          [p[0] + tick[0], p[1] + tick[1], p[2] + tick[2]],
        ]);
        return (
          <group key={id}>
            <Line points={[a, b]} color={DIM_LINE_COLOR} lineWidth={1.2} />
            <Line points={ticks[0]} color={DIM_LINE_COLOR} lineWidth={1.2} />
            <Line points={ticks[1]} color={DIM_LINE_COLOR} lineWidth={1.2} />
          </group>
        );
      })}
    </group>
  );
}

/**
 * Sijoittaa Canvasin ulkopuolella olevat mittatekstit (tavallisia DOM-elementtejä)
 * 3D-pisteiden kohdalle joka framella. Kevyempi ja StrictMode-varmempi kuin drei Html.
 */
function LabelProjector({
  specs,
  labels,
}: {
  specs: DimSpec[];
  labels: RefObject<(HTMLElement | null)[]>;
}) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    specs.forEach((s, i) => {
      const el = labels.current[i];
      if (!el) return;
      v.set(s.mid[0], s.mid[1], s.mid[2]).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden';
    });
  });
  return null;
}

// ---- Kamera ---------------------------------------------------------------

/**
 * Rajaa kameran ulkomittojen mukaan. Mittojen muuttuessa säilyttää käyttäjän
 * valitseman katselusuunnan ja liukuu pehmeästi uuteen etäisyyteen.
 */
function CameraRig({ dims, resetKey }: { dims: Dims; resetKey: number }) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const get = useThree((s) => s.get);
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const firstFit = useRef(true);
  const lastReset = useRef(resetKey);

  const radius = 0.5 * Math.hypot(dims.w, dims.h, dims.d);

  useEffect(() => {
    const controls = controlsRef.current;
    const { camera, size } = get();
    if (!controls || !(camera instanceof THREE.PerspectiveCamera)) return;

    const reset = lastReset.current !== resetKey;
    lastReset.current = resetKey;

    const target = new THREE.Vector3(0, dims.h / 2, 0);
    const dir =
      firstFit.current || reset
        ? DEFAULT_DIR.clone()
        : camera.position.clone().sub(controls.target).normalize();

    const aspect = size.width / Math.max(size.height, 1);
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const fitFov = Math.min(vFov, hFov);
    const dist = (radius / Math.sin(fitFov / 2)) * 1.02;
    const pos = target.clone().add(dir.multiplyScalar(dist));

    camera.far = Math.max(100, dist * 20);
    camera.updateProjectionMatrix();

    if (firstFit.current) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      firstFit.current = false;
      goal.current = null;
    } else {
      goal.current = { pos, target };
    }
  }, [dims.w, dims.h, dims.d, radius, resetKey, get]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stop = () => {
      goal.current = null;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, []);

  useFrame((state, delta) => {
    const g = goal.current;
    const controls = controlsRef.current;
    if (!g || !controls) return;
    const t = 1 - Math.exp(-delta * 7);
    state.camera.position.lerp(g.pos, t);
    controls.target.lerp(g.target, t);
    controls.update();
    if (state.camera.position.distanceTo(g.pos) < radius * 0.002 && controls.target.distanceTo(g.target) < radius * 0.002) {
      goal.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.12}
      enablePan
      screenSpacePanning
      minDistance={radius * 0.6}
      maxDistance={radius * 8}
      maxPolarAngle={Math.PI / 2 - 0.04}
    />
  );
}
