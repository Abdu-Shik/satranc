import { formatEval, winPercent } from "../analysis/winrate";

export function EvalBar({
  whiteCp,
  orientation,
}: {
  whiteCp: number | undefined;
  orientation: "white" | "black";
}) {
  const white = whiteCp === undefined ? 50 : winPercent(whiteCp);
  const flipped = orientation === "black";
  return (
    <div
      className={`relative flex w-3 shrink-0 sm:w-5 overflow-hidden rounded-sm bg-stone-700 ${flipped ? "flex-col" : "flex-col-reverse"}`}
      title={whiteCp === undefined ? "no evaluation" : formatEval(whiteCp)}
      data-testid="eval-bar"
    >
      <div className="bg-stone-100 transition-all duration-300" style={{ height: `${white}%` }} />
      <span
        className={`absolute inset-x-0 text-center text-[10px] font-semibold ${
          white >= 50 !== flipped ? "bottom-1 text-stone-800" : "top-1 text-stone-100"
        }`}
      >
        {whiteCp === undefined ? "" : formatEval(whiteCp).replace("+", "")}
      </span>
    </div>
  );
}
