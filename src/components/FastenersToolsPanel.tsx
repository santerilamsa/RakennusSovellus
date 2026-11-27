import { toolById } from '../core/materials';
import type { FastenerUse } from '../core/types';
import { useT } from '../i18n';

interface Props {
  fasteners: FastenerUse[];
  toolIds: string[];
}

export function FastenersToolsPanel({ fasteners, toolIds }: Props) {
  const { m, pcs, fastenerName, toolName } = useT();
  const tools = toolIds.map((id) => ({ id, tool: toolById(id) }));
  const required = tools.filter((t) => !t.tool?.optional);
  const optional = tools.filter((t) => t.tool?.optional);

  return (
    <div className="two-col">
      <div>
        <h3 className="sub-title">{m.tools.fastenersTitle}</h3>
        {fasteners.length === 0 ? (
          <p className="empty">{m.tools.noFasteners}</p>
        ) : (
          <ul className="item-list">
            {fasteners.map((f, i) => (
              <li key={`${f.fastenerId}-${i}`}>
                <span className="item-qty">{pcs(f.quantity)}</span>
                <span>
                  {fastenerName(f.fastenerId)}
                  {f.note && <span className="item-note"> — {f.note}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="sub-title">{m.tools.toolsTitle}</h3>
        {tools.length === 0 ? (
          <p className="empty">{m.tools.noTools}</p>
        ) : (
          <ul className="item-list tools">
            {[...required, ...optional].map(({ id, tool }) => (
              <li key={id} className={tool?.optional ? 'optional' : undefined}>
                <span className="tool-check" aria-hidden="true">
                  {tool?.optional ? '○' : '●'}
                </span>
                <span>
                  {toolName(id)}
                  {tool?.optional && <span className="badge">{m.tools.optional}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
