import { Chess } from "chess.js";
import { formatEval, scoreToWhiteCp } from "../analysis/winrate";
import type { EngineInfo } from "../engine/uci";

const SHOWN_PLIES = 8;

function pvToSan(fen: string, pv: string[]): string {
  const chess = new Chess(fen);
  const parts: string[] = [];
  for (const uci of pv.slice(0, SHOWN_PLIES)) {
    try {
      const turn = chess.turn();
      const no = chess.moveNumber();
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      parts.push(
        turn === "w"
          ? `${no}. ${move.san}`
          : parts.length === 0
            ? `${no}... ${move.san}`
            : move.san,
      );
    } catch {
      break;
    }
  }
  return parts.join(" ");
}

export function LivePanel({ fen, lines }: { fen: string; lines: EngineInfo[] }) {
  const turn = fen.split(" ")[1] === "b" ? "b" : "w";
  return (
    <div className="border-line bg-panel flex flex-col gap-2 rounded-xl border px-3.5 py-3 text-sm">
      <div className="text-faint flex justify-between text-xs">
        <span className="font-semibold tracking-[0.06em] uppercase">Stockfish</span>
        <span>{lines[0] ? `depth ${lines[0].depth}` : "thinking…"}</span>
      </div>
      <ul className="flex flex-col gap-1">
        {lines.map((line) => (
          <li
            key={line.multipv}
            data-testid="live-line"
            className="flex gap-3 overflow-hidden py-0.5 whitespace-nowrap"
          >
            <span className="w-11 shrink-0 rounded-[5px] bg-[#f2f0ea] py-0.5 text-center font-bold text-[#141414] tabular-nums">
              {"mate" in line.score && line.score.mate !== 0
                ? `${scoreToWhiteCp(line.score, turn) > 0 ? "+" : "-"}M${Math.abs(line.score.mate)}`
                : formatEval(scoreToWhiteCp(line.score, turn))}
            </span>
            <span className="truncate text-[#c9d2cd]">{pvToSan(fen, line.pv)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
