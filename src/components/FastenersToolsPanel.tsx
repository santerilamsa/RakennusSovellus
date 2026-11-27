import { fastenerById, toolById } from '../core/materials';
import type { FastenerUse } from '../core/types';
import { formatNum } from './format';

interface Props {
  fasteners: FastenerUse[];
  toolIds: string[];
}

export function FastenersToolsPanel({ fasteners, toolIds }: Props) {
  const tools = toolIds.map((id) => ({ id, tool: toolById(id) }));
  const required = tools.filter((t) => !t.tool?.optional);
  const optional = tools.filter((t) => t.tool?.optional);

  return (
    <div className="two-col">
      <div>
        <h3 className="sub-title">Ruuvit ja kiinnikkeet</h3>
        {fasteners.length === 0 ? (
          <p className="empty">Ei kiinnikkeitä vielä.</p>
        ) : (
          <ul className="item-list">
            {fasteners.map((f, i) => (
              <li key={`${f.fastenerId}-${i}`}>
                <span className="item-qty">{formatNum(f.quantity)} kpl</span>
                <span>
                  {fastenerById(f.fastenerId)?.name ?? f.fastenerId}
                  {f.note && <span className="item-note"> — {f.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="sub-title">Työkalut</h3>
        {tools.length === 0 ? (
          <p className="empty">Ei työkaluja vielä.</p>
        ) : (
          <ul className="item-list tools">
            {[...required, ...optional].map(({ id, tool }) => (
              <li key={id} className={tool?.optional ? 'optional' : undefined}>
                <span className="tool-check" aria-hidden="true">
                  {tool?.optional ? '○' : '●'}
                </span>
                <span>
                  {tool?.name ?? id}
                  {tool?.optional && <span className="badge">valinnainen</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
