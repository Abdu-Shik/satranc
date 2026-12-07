import type { summarize } from "../analysis/classify";
import { MOVE_LABELS } from "../analysis/types";
import { LABEL_STYLE } from "./labels";

export function Summary({
  summary,
  white,
  black,
}: {
  summary: ReturnType<typeof summarize>;
  white: string;
  black: string;
}) {
  const sides = [
    ["white", summary.white],
    ["black", summary.black],
  ] as const;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-stone-400">
          <th />
          <th className="px-2 text-right font-normal">{white}</th>
          <th className="px-2 text-right font-normal">{black}</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-stone-800">
          <td className="py-1 font-semibold">Accuracy</td>
          {sides.map(([side, s]) => (
            <td
              key={side}
              data-testid={`accuracy-${side}`}
              className="px-2 text-right font-semibold"
            >
              {s.accuracy === null ? "—" : `${s.accuracy.toFixed(1)}%`}
            </td>
          ))}
        </tr>
        {[...MOVE_LABELS].reverse().map((label) => (
          <tr key={label}>
            <td className="py-0.5">
              <span
                className="mr-1 inline-block w-5 font-bold"
                style={{ color: LABEL_STYLE[label].color }}
              >
                {LABEL_STYLE[label].symbol}
              </span>
              {LABEL_STYLE[label].text}
            </td>
            {sides.map(([side, s]) => (
              <td key={side} data-testid={`count-${side}-${label}`} className="px-2 text-right">
                {s.counts[label]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
