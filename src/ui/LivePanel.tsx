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
    <div className="rounded border border-stone-800 p-2 text-sm">
      <div className="mb-1 flex justify-between text-xs text-stone-400">
        <span>Stockfish</span>
        <span>{lines[0] ? `depth ${lines[0].depth}` : "thinking…"}</span>
      </div>
      <ul>
        {lines.map((line) => (
          <li key={line.multipv} data-testid="live-line" className="flex gap-2 truncate py-0.5">
            <span className="w-12 shrink-0 font-mono font-semibold">
              {"mate" in line.score && line.score.mate !== 0
                ? `${scoreToWhiteCp(line.score, turn) > 0 ? "+" : "-"}M${Math.abs(line.score.mate)}`
                : formatEval(scoreToWhiteCp(line.score, turn))}
            </span>
            <span className="truncate text-stone-300">{pvToSan(fen, line.pv)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
