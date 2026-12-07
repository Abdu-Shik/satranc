import { formatEval, winPercent } from "../analysis/winrate";

/** White's share of the bar = white's win%. Vertical beside the board, or horizontal under it on phones. */
export function EvalBar({
  whiteCp,
  orientation,
  direction = "vertical",
}: {
  whiteCp: number | undefined;
  orientation: "white" | "black";
  direction?: "vertical" | "horizontal";
}) {
  const white = whiteCp === undefined ? 50 : winPercent(whiteCp);
  const text = whiteCp === undefined ? "" : formatEval(whiteCp).replace("+", "");
  const flipped = orientation === "black";
  const label = whiteCp === undefined ? "No evaluation yet" : `Evaluation ${formatEval(whiteCp)}`;

  if (direction === "horizontal") {
    return (
      <div
        role="img"
        aria-label={label}
        data-testid="eval-bar"
        className={`flex h-2 overflow-hidden rounded bg-[#2c3430] ${flipped ? "flex-row-reverse" : ""}`}
      >
        <div className="bg-[#f2f0ea] transition-all duration-300" style={{ width: `${white}%` }} />
      </div>
    );
  }

  const whiteAhead = white >= 50;
  return (
    <div
      role="img"
      aria-label={label}
      data-testid="eval-bar"
      className={`relative flex w-4 shrink-0 overflow-hidden rounded bg-[#2c3430] ${flipped ? "flex-col" : "flex-col-reverse"}`}
    >
      <div className="bg-[#f2f0ea] transition-all duration-300" style={{ height: `${white}%` }} />
      <span
        className={`absolute inset-x-0 text-center text-[9px] font-bold ${
          whiteAhead !== flipped ? "bottom-1 text-[#1b1b1b]" : "top-1 text-[#f2f0ea]"
        }`}
      >
        {text}
      </span>
    </div>
  );
}
