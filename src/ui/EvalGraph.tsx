import type { MouseEvent } from "react";
import type { MoveReview, PositionEval } from "../analysis/types";
import { winPercent } from "../analysis/winrate";
import { LABEL_STYLE } from "./labels";

export interface EvalGraphProps {
  evals: (PositionEval | undefined)[];
  moves: (MoveReview | undefined)[];
  /** ply of the selected game position, or null when off the main line */
  current: number | null;
  onSelect(ply: number): void;
}

const W = 1000;
const H = 100;

/** White's win% over the game; click to jump to a ply. */
export function EvalGraph({ evals, moves, current, onSelect }: EvalGraphProps) {
  const last = Math.max(1, evals.length - 1);
  const x = (ply: number) => (ply / last) * W;
  const y = (cp: number) => H - winPercent(cp);

  let known = 0;
  while (known < evals.length && evals[known]) known++;
  const points = evals.slice(0, known).map((e, ply) => `${x(ply)},${y(e!.whiteCp)}`);
  const area = known > 0 ? `M0,${H} L${points.join(" L")} L${x(known - 1)},${H} Z` : "";

  function click(ev: MouseEvent<HTMLDivElement>) {
    if (evals.length < 2) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
    onSelect(Math.round(ratio * last));
  }

  return (
    <div
      data-testid="eval-graph"
      onClick={click}
      className="border-line relative h-[72px] cursor-pointer overflow-hidden rounded-xl border bg-[#26302b] lg:h-30"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <path d={area} fill="#e7e3da" />
        <line
          x1={0}
          x2={W}
          y1={H / 2}
          y2={H / 2}
          stroke="#6f7c75"
          vectorEffect="non-scaling-stroke"
        />
        {current !== null && (
          <line
            x1={x(current)}
            x2={x(current)}
            y1={0}
            y2={H}
            className="stroke-accent"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {moves.map((m) => {
        if (!m || !["inaccuracy", "mistake", "blunder"].includes(m.label)) return null;
        const after = evals[m.ply];
        if (!after) return null;
        return (
          <span
            key={m.ply}
            title={`${LABEL_STYLE[m.label].text} at ply ${m.ply}`}
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#0f1412]"
            style={{
              left: `${(m.ply / last) * 100}%`,
              top: `${Math.min(94, Math.max(6, y(after.whiteCp)))}%`,
              background: LABEL_STYLE[m.label].color,
            }}
          />
        );
      })}
    </div>
  );
}
