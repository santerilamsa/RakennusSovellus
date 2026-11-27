import type { ShoppingList } from '../core/types';
import { formatEur, formatNum } from './format';

export function ShoppingListPanel({ list }: { list: ShoppingList }) {
  if (list.lines.length === 0) {
    return <p className="empty">Ostoslista on vielä tyhjä — se täyttyy, kun mallin osat ja sahaussuunnitelma on laskettu.</p>;
  }
  const groups = [
    { kind: 'lumber' as const, title: 'Puutavara' },
    { kind: 'fastener' as const, title: 'Kiinnikkeet ja tarvikkeet' },
  ];
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Tuote</th>
            <th className="num">Määrä</th>
            <th className="num">á-hinta</th>
            <th className="num">Yhteensä</th>
          </tr>
        </thead>
        {groups.map((g) => {
          const lines = list.lines.filter((l) => l.kind === g.kind);
          if (lines.length === 0) return null;
          return (
            <tbody key={g.kind}>
              <tr className="group-row">
                <th colSpan={4}>{g.title}</th>
              </tr>
              {lines.map((l) => (
                <tr key={`${l.kind}-${l.itemId}-${l.label}`}>
                  <td>{l.label}</td>
                  <td className="num">{formatNum(l.quantity)} kpl</td>
                  <td className="num">{formatEur(l.unitPrice)}</td>
                  <td className="num">{formatEur(l.total)}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
        <tfoot>
          <tr>
            <th colSpan={3}>Yhteensä (arvio)</th>
            <td className="num total">{formatEur(list.total)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="note">Hinnat ovat suuntaa-antavia. Tarkista saatavuus ja hinnat omasta rautakaupastasi.</p>
    </div>
  );
}
