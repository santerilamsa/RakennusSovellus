import { useEffect, useMemo, useState } from 'react';
import {
  buildAssemblyPlan,
  resultAt,
  stageFrames,
  stageGather,
  type AssemblyFrame,
  type AssemblyPlan,
} from '../core/assembly';
import { profileById } from '../core/materials';
import type { BuildResult, ParamValues, ProjectModel } from '../core/types';
import { useT } from '../i18n';
import { splitSentences } from './sentences';
import { useThumbnail } from './thumbnails';
import { Viewer3D } from './Viewer3D';
import './BuildMode.css';

interface Props {
  model: ProjectModel;
  values: ParamValues;
  result: BuildResult;
  step: number;
  onStepChange: (step: number) => void;
  onClose: () => void;
}

/**
 * Rakennustila: koko näytön kuva kuvalta -ohje. Jokainen vaihe jaetaan kuviin
 * (yksi kuva per osa), ja 3D-näkymä kokoaa valitun kuvan kappaleet paikalleen.
 */
export function BuildMode({ model, values, result, step, onStepChange, onClose }: Props) {
  const { m, t, fmt, toolName } = useT();
  const plan = useMemo(() => buildAssemblyPlan(result), [result]);
  const steps = result.steps;
  const stepCount = Math.max(1, steps.length);
  const s = Math.min(step, stepCount - 1);
  const stage = plan.stages[s];
  const frames = useMemo(() => stageFrames(plan, s), [plan, s]);
  const gather = useMemo(() => stageGather(plan, result, s), [plan, result, s]);
  /** -1 = koko vaihe ("Katso"), muuten kuvan indeksi. */
  const [frame, setFrame] = useState(-1);
  const [replay, setReplay] = useState(0);
  const [done, setDone] = useState<Set<number>>(() => new Set());

  const current = steps[s];
  const f = frame >= 0 ? frames[frame] : undefined;
  const segment = f
    ? { start: f.start, end: f.end, key: `${s}:${frame}:${replay}` }
    : { start: stage?.start ?? 0, end: stage?.end ?? 0, key: `${s}:all:${replay}` };

  const goStep = (i: number) => {
    const next = Math.max(0, Math.min(stepCount - 1, i));
    setFrame(-1);
    onStepChange(next);
  };

  // Esc sulkee, nuolet vaihtavat kuvaa; sivun vieritys lukitaan.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') {
        if (frame < frames.length - 1) setFrame(frame + 1);
        else if (s < stepCount - 1) goStep(s + 1);
      }
      if (e.key === 'ArrowLeft') {
        if (frame > -1) setFrame(frame - 1);
        else if (s > 0) goStep(s - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const markDone = () => {
    setDone((d) => new Set(d).add(s));
    if (s < stepCount - 1) goStep(s + 1);
  };

  const partOf = (id: string) => result.parts.find((p) => p.id === id);
  const caption = f
    ? t(m.buildMode.frameCaption, { count: f.count, name: partOf(f.partId)?.name ?? f.partId })
    : t(m.buildMode.watchCaption, { n: s + 1, title: current?.title ?? '' });
  const allDone = steps.length > 0 && steps.every((_, i) => done.has(i));
  const { width, height, depth } = result.overall;
  const cacheKey = `${model.id}|${model.name}|${JSON.stringify(values)}`;

  return (
    <div className="build-mode" role="dialog" aria-modal="true" aria-label={m.buildMode.title}>
      <header className="bm-head">
        <div className="bm-title">
          <strong>{m.buildMode.title}</strong>
          <span>
            {model.name} · {fmt.num(width)} × {fmt.num(depth)} × {fmt.mm(height)}
          </span>
        </div>
        <nav className="bm-dots" aria-label={m.buildMode.stepsNav}>
          {steps.map((st, i) => (
            <button
              key={st.id}
              type="button"
              className={`bm-dot${i === s ? ' active' : ''}${done.has(i) ? ' done' : ''}`}
              aria-current={i === s ? 'step' : undefined}
              aria-label={t(m.buildMode.stepDot, { n: i + 1, title: st.title })}
              title={st.title}
              onClick={() => goStep(i)}
            >
              {done.has(i) && i !== s ? '✓' : i + 1}
            </button>
          ))}
        </nav>
        <button type="button" className="bm-exit" onClick={onClose}>
          {m.buildMode.exit}
        </button>
      </header>

      <div className="bm-body">
        <section className="bm-stage">
          <div className="bm-viewer">
            <Viewer3D result={result} segment={segment} />
            <button type="button" className="bm-replay" onClick={() => setReplay((r) => r + 1)}>
              {m.buildMode.replay}
            </button>
          </div>
          <p className="bm-caption">
            <span className="bm-num">{f ? t(m.buildMode.frameLabel, { n: s + 1, k: frame + 1 }) : s + 1}</span>
            {caption}
          </p>
        </section>

        <ol className="bm-strip" aria-label={m.buildMode.frames}>
          <li>
            <FrameCard
              active={frame === -1}
              label={t(m.buildMode.watch, { s: Math.round((stage?.end ?? 0) - (stage?.start ?? 0)) })}
              play
              cacheKey={`${cacheKey}|${s}|all`}
              build={() => {
                // Vaihe ilman koottuja osia (esim. sahaus): näytä valmis rakennelma.
                const r = resultAt(plan, result, stage?.end ?? 0);
                return r.parts.length > 0 ? r : result;
              }}
              onClick={() => {
                setFrame(-1);
                setReplay((r) => r + 1);
              }}
            />
          </li>
          {frames.map((fr, k) => (
            <li key={`${fr.partId}-${k}`}>
              <FrameCard
                active={frame === k}
                label={`${t(m.buildMode.frameLabel, { n: s + 1, k: k + 1 })} · ${fr.count} × ${partOf(fr.partId)?.name ?? ''}`}
                cacheKey={`${cacheKey}|${s}|${k}`}
                build={() => frameResult(plan, result, fr)}
                onClick={() => {
                  setFrame(k);
                  setReplay((r) => r + 1);
                }}
              />
            </li>
          ))}
          {frames.length === 0 && <li className="bm-strip-empty">{m.buildMode.noFrames}</li>}
        </ol>

        <aside className="bm-panel">
          <h2>
            <span className="bm-step-no">{t(m.buildMode.step, { n: s + 1 })}</span> {current?.title}
          </h2>

          {gather.length > 0 && (
            <div className="bm-box">
              <h3>{m.buildMode.gather}</h3>
              <ul className="bm-gather">
                {gather.map(({ part, count }) => (
                  <li key={part.id}>
                    <span className="bm-qty">{count}×</span>
                    <span className="bm-profile">{profileById(part.profileId)?.label ?? part.profileId}</span>
                    <span className="bm-part">
                      {part.name} <span className="bm-len">@ {fmt.mm(part.length)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {current && current.toolIds.length > 0 && (
            <div className="bm-box">
              <h3>{m.buildMode.tools}</h3>
              <p className="bm-tools">{current.toolIds.map(toolName).join(', ')}</p>
            </div>
          )}

          {current && (
            <div className="bm-do">
              <h3>{m.buildMode.do}</h3>
              <ul className="bm-do-list">
                {splitSentences(current.text).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bm-actions">
            {allDone ? (
              <p className="bm-all-done">{m.buildMode.allDone}</p>
            ) : (
              <button type="button" className="bm-done-btn" onClick={markDone}>
                <span className={`bm-check${done.has(s) ? ' on' : ''}`} aria-hidden="true" />
                {m.buildMode.markDone} ·{' '}
                {s < stepCount - 1 ? t(m.buildMode.next, { n: s + 2 }) : m.buildMode.finish}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Rakennelma kuvan lopussa. */
function frameResult(plan: AssemblyPlan, result: BuildResult, frame: AssemblyFrame): BuildResult {
  return resultAt(plan, result, frame.end);
}

function FrameCard({
  active,
  label,
  play,
  cacheKey,
  build,
  onClick,
}: {
  active: boolean;
  label: string;
  play?: boolean;
  cacheKey: string;
  build: () => BuildResult;
  onClick: () => void;
}) {
  const url = useThumbnail(cacheKey, build);
  return (
    <button type="button" className={`bm-frame${active ? ' active' : ''}`} aria-pressed={active} onClick={onClick}>
      <span className="bm-frame-img">
        {url ? <img src={url} alt="" /> : <span className="bm-frame-ph" />}
        {play && <span className="bm-play" aria-hidden="true" />}
      </span>
      <span className="bm-frame-label">{label}</span>
    </button>
  );
}
