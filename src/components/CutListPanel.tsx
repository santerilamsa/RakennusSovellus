import { profileById, SAW_KERF } from '../core/materials';
import type { CutPlan, Part } from '../core/types';
import { useT, type I18n } from '../i18n';

interface Props {
  plan: CutPlan;
  parts: Part[];
}

export function CutListPanel({ plan, parts }: Props) {
  const i18n = useT();
  const { m, t, fmt, pcs } = i18n;
  return (
    <div className="cutlist">
      <h3 className="sub-title">{m.cuts.parts}</h3>
      {parts.length === 0 ? (
        <p className="empty">{m.cuts.noParts}</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{m.cuts.part}</th>
                <th>{m.cuts.profile}</th>
                <th className="num">{m.cuts.length}</th>
                <th className="num">{m.cuts.qty}</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{profileById(p.profileId)?.label ?? p.profileId}</td>
                  <td className="num">{fmt.mm(p.length)}</td>
                  <td className="num">{pcs(p.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">{m.cuts.profileNote}</p>
        </div>
      )}

      <h3 className="sub-title">{m.cuts.plan}</h3>
      {plan.unplaceable.length > 0 && (
        <div className="warning" role="alert">
          <strong>{m.cuts.tooLongTitle}</strong>{' '}
          {plan.unplaceable.map((c) => `${c.partName} ${fmt.mm(c.length)}`).join(', ')} {m.cuts.tooLongText}
        </div>
      )}
      {plan.boards.length === 0 ? (
        <p className="empty">{m.cuts.empty}</p>
      ) : (
        <>
          <PlanSummary plan={plan} i18n={i18n} />
          <ol className="boards">
            {plan.boards.map((b, i) => (
              <BoardBar key={i} index={i + 1} board={b} i18n={i18n} />
            ))}
          </ol>
          <p className="note">
            {t(m.cuts.note, { kerf: SAW_KERF })}
          </p>
        </>
      )}
    </div>
  );
}

function PlanSummary({ plan, i18n: { m, t, fmt } }: { plan: CutPlan; i18n: I18n }) {
  const totalLen = plan.boards.reduce((s, b) => s + b.stockLength, 0);
  const totalWaste = plan.boards.reduce((s, b) => s + b.waste, 0);
  const pct = totalLen > 0 ? (totalWaste / totalLen) * 100 : 0;
  return (
    <p className="plan-summary">
      <span>
        <Bold text={t(plan.boards.length === 1 ? m.cuts.boardsOne : m.cuts.boards, { n: '\u0000' })} value={String(plan.boards.length)} />
      </span>
      <span>
        <Bold text={t(m.cuts.totalLength, { len: '\u0000' })} value={fmt.m(totalLen)} />
      </span>
      <span>
        {m.cuts.waste} <b>{fmt.num(pct)} %</b>
      </span>
    </p>
  );
}

function BoardBar({
  index,
  board,
  i18n: { m, t, fmt },
}: {
  index: number;
  board: CutPlan['boards'][number];
  i18n: I18n;
}) {
  const profile = profileById(board.profileId);
  const L = board.stockLength || 1;
  return (
    <li className="board">
      <div className="board-head">
        <span className="board-no">#{index}</span>
        <span className="board-name">
          {profile?.label ?? board.profileId} × {fmt.m(board.stockLength)}
        </span>
        <span className="board-waste">
          {m.cuts.waste} {fmt.mm(Math.round(board.waste))}
        </span>
      </div>
      <div className="board-bar" role="img" aria-label={describeBoard(board, { m, t, fmt })}>
        {board.cuts.map((c, i) => (
          <div
            key={i}
            className="cut"
            style={{ flexBasis: `${(c.length / L) * 100}%` }}
            title={`${c.partName} ${fmt.mm(c.length)}`}
          >
            <span className="cut-label">
              <span className="cut-name">{c.partName}</span>
              <span className="cut-len">{fmt.num(c.length)}</span>
            </span>
          </div>
        ))}
        {board.waste > 0 && (
          <div
            className="waste"
            style={{ flexBasis: `${(board.waste / L) * 100}%` }}
            title={t(m.cuts.wasteTitle, { len: fmt.mm(Math.round(board.waste)) })}
          />
        )}
      </div>
      {/* Näkyy vain tulosteessa (PrintSheet.css). */}
      <p className="board-cuts">{board.cuts.map((c) => `${c.partName} ${fmt.mm(c.length)}`).join(' · ')}</p>
    </li>
  );
}

function describeBoard(b: CutPlan['boards'][number], { m, t, fmt }: Pick<I18n, 'm' | 't' | 'fmt'>) {
  const cuts = b.cuts.map((c) => `${c.partName} ${fmt.mm(c.length)}`).join(', ');
  return t(m.cuts.boardAria, { len: fmt.mm(b.stockLength), cuts, waste: fmt.mm(Math.round(b.waste)) });
}

/** Lihavoi käännöksen paikan (merkitty \u0000): "<b>3</b> lautaa" / "<b>3</b> boards". */
function Bold({ text, value }: { text: string; value: string }) {
  const [before, after = ''] = text.split('\u0000');
  return (
    <>
      {before}
      <b>{value}</b>
      {after}
    </>
  );
}
