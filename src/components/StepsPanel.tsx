import { useT } from '../i18n';
import type { BuildStep } from '../core/types';

interface Props {
  steps: BuildStep[];
  active: number;
  onSelect: (index: number) => void;
}

export function StepsPanel({ steps, active, onSelect }: Props) {
  const { m, t, toolName } = useT();
  if (steps.length === 0) {
    return <p className="empty">{m.steps.empty}</p>;
  }
  const current = steps[active];
  return (
    <div className="steps">
      <div className="step-nav">
        <button type="button" className="btn" onClick={() => onSelect(active - 1)} disabled={active === 0}>
          {m.steps.prev}
        </button>
        <span className="step-count">
          {t(m.steps.counter, { n: active + 1, total: steps.length })}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onSelect(active + 1)}
          disabled={active === steps.length - 1}
        >
          {m.steps.next}
        </button>
      </div>

      <ol className="step-list">
        {steps.map((s, i) => (
          <li key={s.id} className={i === active ? 'step active' : i < active ? 'step done' : 'step'}>
            <button
              type="button"
              className="step-head"
              onClick={() => onSelect(i)}
              aria-current={i === active ? 'step' : undefined}
            >
              <span className="step-no">{i + 1}</span>
              <span className="step-title">{s.title}</span>
            </button>
            {i === active && current && (
              <div className="step-body">
                <p>{s.text}</p>
                {s.toolIds.length > 0 && (
                  <p className="step-tools">
                    <span className="muted">{m.steps.tools}</span>{' '}
                    {s.toolIds.map(toolName).join(', ')}
                  </p>
                )}
                {s.highlightPartIds.length > 0 && (
                  <p className="muted small">{m.steps.highlighted}</p>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
