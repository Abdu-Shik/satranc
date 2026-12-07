import type { MoveLabel } from "../analysis/types";
import { isError, LABEL_STYLE } from "./labels";

/** Box under the board explaining the selected game move. */
export function Verdict({
  label,
  title,
  detail,
}: {
  label: MoveLabel;
  title: string;
  detail: string | null;
}) {
  const style = LABEL_STYLE[label];
  const bad = isError(label);
  return (
    <div
      data-testid="better-move"
      className={`flex items-start gap-3 rounded-[10px] border px-4 py-3.5 ${
        bad ? "border-[#5a2a2e] bg-[#2a1719]" : "border-line bg-chip"
      }`}
    >
      <span
        className="flex h-6 min-w-7.5 flex-none items-center justify-center rounded-md px-1.5 text-[13px] font-extrabold text-[#141414]"
        style={{ background: style.color }}
      >
        {style.symbol}
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold">{title}</span>
        {detail && (
          <span className={`text-sm ${bad ? "text-[#e3c9cb]" : "text-muted"}`}>{detail}</span>
        )}
      </div>
    </div>
  );
}
