import { useState, type CSSProperties } from 'react';
import type { ParamDef, ParamValues } from '../core/types';
import { clampParam } from '../urlState';
import { formatNum } from './format';

interface Props {
  params: ParamDef[];
  values: ParamValues;
  onChange: (id: string, value: number) => void;
  onReset: () => void;
}

export function ParamPanel({ params, values, onChange, onReset }: Props) {
  const isDefault = params.every((p) => values[p.id] === p.default);
  return (
    <section className="panel param-panel" aria-labelledby="param-title">
      <h2 id="param-title" className="panel-title">
        Mitat
      </h2>
      {params.length === 0 && <p className="empty">Tällä mallilla ei ole säädettäviä mittoja.</p>}
      {params.map((p) => (
        <ParamRow key={p.id} param={p} value={values[p.id] ?? p.default} onChange={onChange} />
      ))}
      <button type="button" className="btn btn-ghost" onClick={onReset} disabled={isDefault}>
        ↺ Palauta oletukset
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
  const inputId = `param-${p.id}`;
  const pct = ((value - p.min) / (p.max - p.min || 1)) * 100;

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
          <span className="unit">{p.unit}</span>
        </span>
      </div>
      <input
        type="range"
        aria-label={`${p.label} (liukusäädin)`}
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
        <span>{formatNum(p.min)}</span>
        {value !== p.default && (
          <button type="button" className="link-btn" onClick={() => onChange(p.id, p.default)}>
            oletus {formatNum(p.default)}
          </button>
        )}
        <span>{formatNum(p.max)}</span>
      </div>
      {p.help && <p className="param-help">{p.help}</p>}
    </div>
  );
}
