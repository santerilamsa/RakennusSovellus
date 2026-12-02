import { useState, type CSSProperties } from 'react';
import type { ParamDef, ParamValues } from '../core/types';
import { clampParam } from '../urlState';
import { useT } from '../i18n';

interface Props {
  params: ParamDef[];
  values: ParamValues;
  onChange: (id: string, value: number) => void;
  onReset: () => void;
}

export function ParamPanel({ params, values, onChange, onReset }: Props) {
  const { m } = useT();
  const isDefault = params.every((p) => values[p.id] === p.default);
  return (
    <section className="panel param-panel" aria-labelledby="param-title">
      <h2 id="param-title" className="panel-title">
        {m.params.title}
      </h2>
      {params.length === 0 && <p className="empty">{m.params.empty}</p>}
      {params.map((p) => (
        <ParamRow key={p.id} param={p} value={values[p.id] ?? p.default} onChange={onChange} />
      ))}
      <button type="button" className="btn btn-ghost" onClick={onReset} disabled={isDefault}>
        {m.params.reset}
      </button>
    </section>
  );
}

function ParamRow({
  param: p,
  value,
  onChange,
}: {
  param: ParamDef;
  value: number;
  onChange: (id: string, value: number) => void;
}) {
  // Numerokentän luonnos: annetaan kirjoittaa vapaasti, rajataan vasta kun arvo vahvistetaan.
  const [draft, setDraft] = useState<string | null>(null);
  const { m, t, fmt } = useT();
  const inputId = `param-${p.id}`;
  const pct = ((value - p.min) / (p.max - p.min || 1)) * 100;
  // Millimetrimitat näytetään myös sentteinä; kirjoittaessa sentit seuraavat luonnosta.
  const typed = draft?.trim() ? Number(draft.replace(',', '.')) : NaN;
  const cm = p.unit === 'mm' ? (Number.isFinite(typed) ? typed : value) / 10 : null;

  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.replace(',', '.'));
    if (draft.trim() !== '' && Number.isFinite(n)) onChange(p.id, clampParam(p, n));
    setDraft(null);
  };

  return (
    <div className="param">
      <div className="param-head">
        <label htmlFor={inputId}>{p.label}</label>
        {cm !== null && <span className="param-cm">{fmt.num(cm)} cm</span>}
        <span className="param-input">
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={p.min}
            max={p.max}
            step={p.step}
            value={draft ?? String(value)}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') setDraft(null);
            }}
          />
          <span className="unit">{m.units[p.unit]}</span>
        </span>
      </div>
      <input
        type="range"
        aria-label={t(m.params.slider, { label: p.label })}
        min={p.min}
        max={p.max}
        step={p.step}
        value={value}
        style={{ '--fill': `${pct}%` } as CSSProperties}
        onChange={(e) => {
          setDraft(null);
          onChange(p.id, clampParam(p, Number(e.target.value)));
        }}
      />
      <div className="param-range">
        <span>{fmt.num(p.min)}</span>
        {value !== p.default && (
          <button type="button" className="link-btn" onClick={() => onChange(p.id, p.default)}>
            {t(m.params.default, { v: fmt.num(p.default) })}
          </button>
        )}
        <span>{fmt.num(p.max)}</span>
      </div>
      {p.help && <p className="param-help">{p.help}</p>}
    </div>
  );
}
