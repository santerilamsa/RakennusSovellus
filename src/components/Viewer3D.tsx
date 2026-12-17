import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Edges, Grid, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { buildAssemblyPlan, pieceProgress, stageAt, type AssemblyPiece } from '../core/assembly';
import type { Box, BuildResult } from '../core/types';
import { useT, type I18n } from '../i18n';
import { Viewer3DBoundary } from './Viewer3DBoundary';
import { canWebGL } from './webgl';
import './Viewer3D.css';

interface Props {
  result: BuildResult;
  highlightPartIds?: string[];
  /** Valittu ohjevaihe: kokoamisanimaatio hyppää sen alkuun. */
  activeStep?: number;
  /** Kokoamisanimaatio siirtyi toiseen vaiheeseen. */
  onStepChange?: (stepIndex: number) => void;
  /** Kokoamisanimaatio avattiin. */
  onAssembleStart?: () => void;
  /** Tallennettavan videon tiedostonimen alku. */
  videoName?: string;
  /**
   * Ohjattu tila (rakennustila): näyttää kokoamisen aikavälin start…end ja pysähtyy.
   * Uusi `key` toistaa välin uudelleen. Omat Kokoa- ja toistokontrollit piilotetaan.
   */
  segment?: { start: number; end: number; key: string | number };
  /** Lisänappi työkalurivin loppuun (esim. rakennustilan avaus). Ei näytetä ohjatussa tilassa. */
  toolbarExtra?: ReactNode;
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

/** 3D-näkymä, joka korvautuu ilmoituksella, jos WebGL ei ole käytettävissä. */
export function Viewer3D(props: Props) {
  const { m } = useT();
  const [supported] = useState(() => canWebGL());
  const fallback = (
    <div className="viewer3d viewer3d--empty" role="status">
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
        <p className="viewer3d__empty-title">{m.viewer.noWebglTitle}</p>
        <p className="viewer3d__empty-text">{m.viewer.noWebglText}</p>
        <p className="viewer3d__empty-text">{m.viewer.noWebglHint}</p>
      </div>
    </div>
  );
  if (!supported) return fallback;
  return (
    <Viewer3DBoundary fallback={fallback}>
      <Viewer3DInner {...props} />
    </Viewer3DBoundary>
  );
}

function Viewer3DInner({
  result,
  highlightPartIds,
  activeStep,
  onStepChange,
  onAssembleStart,
  videoName,
  segment,
  toolbarExtra,
}: Props) {
  const [showDims, setShowDims] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const i18n = useT();
  const { m, t, fmt } = i18n;

  // ---- Kokoamisanimaatio ----
  const plan = useMemo(() => buildAssemblyPlan(result), [result]);
  const [animOn, setAnimOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [stage, setStage] = useState(0);
  const [recording, setRecording] = useState(false);
  const time = useRef(0);
  const stageRef = useRef(0);
  const scrubRef = useRef<HTMLInputElement>(null);
  const timeLabelRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  /** Kuva kuvalta -tila: toisto pysähtyy tähän aikaan (null = toista loppuun asti). */
  const stopAt = useRef<number | null>(null);
  const [continuous, setContinuous] = useState(false);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const goToStage = (i: number) => {
    stageRef.current = i;
    setStage(i);
    onStepChange?.(i);
  };

  /** Kutsutaan joka framella Canvasin sisältä. */
  const onTick = (tNow: number) => {
    if (scrubRef.current) scrubRef.current.value = String(tNow);
    if (timeLabelRef.current) timeLabelRef.current.textContent = `${clock(tNow)} / ${clock(plan.duration)}`;
    const s = stageAt(plan, tNow);
    if (s !== stageRef.current) goToStage(s);
    if (playing && stopAt.current !== null && tNow >= stopAt.current) {
      setPlaying(false);
    } else if (playing && tNow >= plan.duration) {
      setPlaying(false);
      const rec = recorderRef.current;
      // Pieni tauko lopussa, jotta valmis rakennelma näkyy videolla.
      if (rec && rec.state === 'recording') window.setTimeout(() => rec.state === 'recording' && rec.stop(), 1200);
    }
  };

  /** Kokoaa yhden vaiheen ja pysähtyy sen loppuun (kuva kuvalta). */
  const playStage = (i: number, notify = true) => {
    const st = plan.stages[i];
    if (!st) return;
    time.current = st.start;
    stopAt.current = Math.max(st.start, st.end - 0.001);
    stageRef.current = i;
    setStage(i);
    if (notify) onStepChange?.(i);
    setContinuous(false);
    setPlaying(true);
  };

  /** Toistaa koko kokoamisen videona. */
  const playAll = (fromStart: boolean) => {
    stopAt.current = null;
    if (fromStart || time.current >= plan.duration) {
      time.current = 0;
      goToStage(0);
    }
    setContinuous(true);
    setPlaying(true);
  };

  const startAssembly = () => {
    setAnimOn(true);
    playStage(0);
    onAssembleStart?.();
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state === 'recording') rec.stop();
  };

  const closeAssembly = () => {
    stopRecording();
    setAnimOn(false);
    setPlaying(false);
  };

  const togglePlay = () => {
    if (playing) setPlaying(false);
    else playAll(false);
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      window.alert(m.viewer.recordUnsupported);
      return;
    }
    const mimeType = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((type) =>
      MediaRecorder.isTypeSupported(type),
    );
    const stream = canvas.captureStream(30);
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 8_000_000 });
    } catch {
      stream.getTracks().forEach((tr) => tr.stop());
      window.alert(m.viewer.recordUnsupported);
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      recorderRef.current = null;
      // Näkymä poistui kesken tallennuksen: hylkää keskeneräinen video, älä lataa sitä.
      if (unmounted.current) return;
      setRecording(false);
      if (chunks.length === 0) return;
      const type = rec.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type });
      const ext = type.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${videoName ?? 'rakennusapp'}-${m.viewer.videoFile}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    };
    recorderRef.current = rec;
    setRecording(true);
    setAnimOn(true);
    playAll(true);
    rec.start(250);
  };

  // Tallennus pysähtyy (ja video hylätään), jos näkymä poistuu kesken.
  const unmounted = useRef(false);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') rec.stop();
    };
  }, []);

  // Ohjattu tila: toista annettu väli aina, kun se vaihtuu.
  const segStart = segment?.start;
  const segEnd = segment?.end;
  const segKey = segment?.key;
  useEffect(() => {
    if (segStart === undefined || segEnd === undefined) return;
    time.current = segStart;
    stopAt.current = Math.max(segStart, segEnd - 0.001);
    stageRef.current = stageAt(plan, segStart);
    setStage(stageRef.current);
    setAnimOn(true);
    setContinuous(false);
    setPlaying(true);
  }, [segStart, segEnd, segKey, plan]);

  // Käyttäjä valitsi vaiheen ohjeesta: kokoa se vaihe.
  useEffect(() => {
    if (segment || !animOn || recording || activeStep === undefined || activeStep === stageRef.current) return;
    playStage(activeStep, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- vain vaiheen vaihtuessa
  }, [activeStep, animOn, plan]);

  const animStage = plan.stages[Math.min(stage, plan.stages.length - 1)];
  const animHighlight = new Set(animStage?.highlightPartIds ?? []);
  const lift = Math.max(result.overall.height * 0.35, 250);
  const dimsVisible = showDims && !recording;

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
        onCreated={({ gl }) => {
          canvasRef.current = gl.domElement;
        }}
      >
        <color attach="background" args={[FLOOR_COLOR]} />
        <Lights dims={dims} />
        <Floor dims={dims} />
        {animOn ? (
          <group>
            <AssemblyClock time={time} playing={playing} duration={plan.duration} onTick={onTick} />
            {plan.pieces.map((piece) => {
              const i = result.parts.findIndex((p) => p.id === piece.partId);
              const hi = segment
                ? piece.start >= segment.start - 1e-6 && piece.start < segment.end
                : animHighlight.has(piece.partId) && piece.stepIndex <= stage;
              return (
                <AnimatedPiece
                  key={`${piece.partId}-${piece.index}`}
                  piece={piece}
                  time={time}
                  lift={lift}
                  color={WOOD_COLORS[i % WOOD_COLORS.length]}
                  state={hi ? 'highlight' : 'normal'}
                  ghost={!!segment}
                />
              );
            })}
          </group>
        ) : (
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
        )}
        {dimsVisible && (
          <>
            <DimensionLines specs={specs} />
            <LabelProjector specs={specs} labels={labelRefs} />
          </>
        )}
        <CameraRig dims={dims} resetKey={resetKey} autoRotate={animOn && playing && continuous && !reducedMotion} />
      </Canvas>

      {dimsVisible && (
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
        {!segment && (
        <button
          type="button"
          className="viewer3d__btn viewer3d__btn--accent"
          title={animOn ? m.viewer.closeAnim : m.viewer.assembleTitle}
          aria-pressed={animOn}
          onClick={animOn ? closeAssembly : startAssembly}
        >
          {m.viewer.assemble}
        </button>
        )}
        {!segment && toolbarExtra}
      </div>

      {segment ? null : animOn ? (
        <div className="viewer3d__player">
          <button
            type="button"
            className="viewer3d__btn viewer3d__btn--icon"
            onClick={() => playStage(Math.max(0, stage - 1))}
            disabled={recording || stage === 0}
            aria-label={m.viewer.prevStep}
            title={m.viewer.prevStep}
          >
            ‹
          </button>
          <button
            type="button"
            className="viewer3d__btn viewer3d__btn--icon"
            onClick={() => playStage(Math.min(plan.stages.length - 1, stage + 1))}
            disabled={recording || stage >= plan.stages.length - 1}
            aria-label={m.viewer.nextStep}
            title={m.viewer.nextStep}
          >
            ›
          </button>
          <button
            type="button"
            className="viewer3d__btn viewer3d__btn--icon"
            onClick={togglePlay}
            disabled={recording}
            aria-label={playing ? m.viewer.pause : m.viewer.play}
            title={playing ? m.viewer.pause : m.viewer.play}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <button
            type="button"
            className="viewer3d__btn viewer3d__btn--icon"
            onClick={() => playAll(true)}
            disabled={recording}
            aria-label={m.viewer.replay}
            title={m.viewer.replay}
          >
            ↺
          </button>
          <input
            ref={scrubRef}
            className="viewer3d__scrub"
            type="range"
            min={0}
            max={plan.duration}
            step={0.01}
            defaultValue={0}
            disabled={recording}
            aria-label={m.viewer.timeline}
            onInput={(e) => {
              stopAt.current = null;
              setPlaying(false);
              time.current = Number(e.currentTarget.value);
            }}
          />
          <span className="viewer3d__step">
            {t(m.viewer.stepShort, { n: Math.min(stage, plan.stages.length - 1) + 1, total: plan.stages.length })}
          </span>
          <span ref={timeLabelRef} className="viewer3d__time" aria-hidden="true" />
          <button
            type="button"
            className="viewer3d__btn viewer3d__btn--rec"
            onClick={startRecording}
            disabled={recording}
            aria-pressed={recording}
          >
            {recording ? m.viewer.recording : m.viewer.record}
          </button>
        </div>
      ) : (
        <p className="viewer3d__hint">{m.viewer.hint}</p>
      )}
    </div>
  );
}

/** Sekunnit muotoon m:ss. */
function clock(s: number): string {
  const total = Math.floor(s);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// ---- Kokoamisanimaatio ------------------------------------------------------

/** Kuljettaa animaation kelloa ja ilmoittaa ajan joka framella. */
function AssemblyClock({
  time,
  playing,
  duration,
  onTick,
}: {
  time: RefObject<number>;
  playing: boolean;
  duration: number;
  onTick: (t: number) => void;
}) {
  useFrame((_, delta) => {
    if (playing) time.current = Math.min(duration, time.current + Math.min(delta, 0.1));
    onTick(Math.min(time.current, duration));
  });
  return null;
}

/** Kappale, joka laskeutuu ylhäältä paikalleen omalla vuorollaan. */
function AnimatedPiece({
  piece,
  time,
  lift,
  color,
  state,
  ghost = false,
}: {
  piece: AssemblyPiece;
  time: RefObject<number>;
  lift: number;
  color: string;
  state: PartState;
  /** Näytä paikalleen tulevan kappaleen haamu, kunnes kappale on paikallaan. */
  ghost?: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const ghostRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = pieceProgress(piece, time.current);
    mesh.visible = p > 0;
    mesh.position.y = (piece.box.y + (1 - p) * lift) * MM;
    if (ghostRef.current) ghostRef.current.visible = p < 1;
  });
  return (
    <>
      <PartBox box={piece.box} color={color} state={state} meshRef={ref} />
      {ghost && <PartBox box={piece.box} color={color} state="dim" meshRef={ghostRef} />}
    </>
  );
}

// ---------------------------------------------------------------------------

type PartState = 'normal' | 'highlight' | 'dim';

function PartBox({
  box,
  color,
  state,
  meshRef,
}: {
  box: Box;
  color: string;
  state: PartState;
  meshRef?: Ref<THREE.Mesh>;
}) {
  const dim = state === 'dim';
  const hi = state === 'highlight';
  return (
    <mesh
      ref={meshRef}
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
function CameraRig({ dims, resetKey, autoRotate = false }: { dims: Dims; resetKey: number; autoRotate?: boolean }) {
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
      autoRotate={autoRotate}
      autoRotateSpeed={0.8}
      minDistance={radius * 0.6}
      maxDistance={radius * 8}
      maxPolarAngle={Math.PI / 2 - 0.04}
    />
  );
}
