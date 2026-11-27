import { profileById, SAW_KERF } from '../core/materials';
import type { CutPlan, Part } from '../core/types';
import { formatM, formatMm, formatNum } from './format';

interface Props {
  plan: CutPlan;
  parts: Part[];
}

export function CutListPanel({ plan, parts }: Props) {
  return (
    <div className="cutlist">
      <h3 className="sub-title">Osaluettelo</h3>
      {parts.length === 0 ? (
        <p className="empty">Ei osia vielä.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Osa</th>
                <th>Profiili</th>
                <th className="num">Pituus</th>
                <th className="num">Määrä</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{profileById(p.profileId)?.label ?? p.profileId}</td>
                  <td className="num">{formatMm(p.length)}</td>
                  <td className="num">{p.quantity} kpl</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="sub-title">Sahaussuunnitelma</h3>
      {plan.unplaceable.length > 0 && (
        <div className="warning" role="alert">
          <strong>Liian pitkiä osia:</strong>{' '}
          {plan.unplaceable.map((c) => `${c.partName} ${formatMm(c.length)}`).join(', ')} — näitä ei saa
          mistään myyntipituudesta. Jatka osa tai valitse pienempi mitta.
        </div>
      )}
      {plan.boards.length === 0 ? (
        <p className="empty">Sahaussuunnitelma on vielä tyhjä.</p>
      ) : (
        <>
          <PlanSummary plan={plan} />
          <ol className="boards">
            {plan.boards.map((b, i) => (
              <BoardBar key={i} index={i + 1} board={b} />
            ))}
          </ol>
          <p className="note">
            Sahausjärjestys vasemmalta oikealle. Terän leveys {SAW_KERF} mm on laskettu mukaan hukkaan.
          </p>
        </>
      )}
    </div>
  );
}

function PlanSummary({ plan }: { plan: CutPlan }) {
  const totalLen = plan.boards.reduce((s, b) => s + b.stockLength, 0);
  const totalWaste = plan.boards.reduce((s, b) => s + b.waste, 0);
  const pct = totalLen > 0 ? (totalWaste / totalLen) * 100 : 0;
  return (
    <p className="plan-summary">
      <span>
        <b>{plan.boards.length}</b> lautaa
      </span>
      <span>
        <b>{formatM(totalLen)}</b> yhteensä
      </span>
      <span>
        hukka <b>{formatNum(pct)} %</b>
      </span>
    </p>
  );
}

function BoardBar({ index, board }: { index: number; board: CutPlan['boards'][number] }) {
  const profile = profileById(board.profileId);
  const L = board.stockLength || 1;
  return (
    <li className="board">
      <div className="board-head">
        <span className="board-no">#{index}</span>
        <span className="board-name">
          {profile?.label ?? board.profileId} × {formatM(board.stockLength)}
        </span>
        <span className="board-waste">hukka {formatMm(Math.round(board.waste))}</span>
      </div>
      <div className="board-bar" role="img" aria-label={describeBoard(board)}>
        {board.cuts.map((c, i) => (
          <div
            key={i}
            className="cut"
            style={{ flexBasis: `${(c.length / L) * 100}%` }}
            title={`${c.partName} ${formatMm(c.length)}`}
          >
            <span className="cut-label">
              <span className="cut-name">{c.partName}</span>
              <span className="cut-len">{formatNum(c.length)}</span>
            </span>
          </div>
        ))}
        {board.waste > 0 && (
          <div
            className="waste"
            style={{ flexBasis: `${(board.waste / L) * 100}%` }}
            title={`Hukka ${formatMm(Math.round(board.waste))}`}
          />
        )}
      </div>
    </li>
  );
}

function describeBoard(b: CutPlan['boards'][number]) {
  const cuts = b.cuts.map((c) => `${c.partName} ${c.length} mm`).join(', ');
  return `Lauta ${b.stockLength} mm: ${cuts}. Hukka ${Math.round(b.waste)} mm.`;
}
