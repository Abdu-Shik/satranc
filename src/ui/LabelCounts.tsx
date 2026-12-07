import type { summarize } from "../analysis/classify";
import type { MoveLabel } from "../analysis/types";
import { LABEL_STYLE } from "./labels";

const SHOWN: MoveLabel[] = ["best", "good", "inaccuracy", "mistake", "blunder"];
const SHORT: Partial<Record<MoveLabel, string>> = { inaccuracy: "Inacc." };

/** Label counts per side, white · black. */
export function LabelCounts({ summary }: { summary: ReturnType<typeof summarize> }) {
  return (
    <div className="grid grid-cols-5 gap-1.5" aria-label="Move labels, white · black">
      {SHOWN.map((label) => (
        <div
          key={label}
          className="bg-chip border-line flex flex-col items-center gap-0.5 rounded-lg border px-1.5 py-2"
        >
          <span className="text-xs font-extrabold" style={{ color: LABEL_STYLE[label].color }}>
            {LABEL_STYLE[label].symbol}
          </span>
          <span className="text-[13px] font-semibold tabular-nums">
            <span data-testid={`count-white-${label}`}>{summary.white.counts[label]}</span>
            {" · "}
            <span data-testid={`count-black-${label}`}>{summary.black.counts[label]}</span>
          </span>
          <span className="text-faint hidden text-[11px] sm:block">
            {SHORT[label] ?? LABEL_STYLE[label].text}
          </span>
        </div>
      ))}
    </div>
  );
}
