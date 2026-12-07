import type { MoveLabel } from "../analysis/types";
import type { PlayerSide } from "../chesscom/types";

const REASONS: Record<string, string> = {
  checkmated: "checkmate",
  resigned: "resignation",
  timeout: "time",
  abandoned: "abandonment",
  agreed: "draw agreed",
  repetition: "repetition",
  stalemate: "stalemate",
  insufficient: "insufficient material",
  "50move": "50-move rule",
  timevsinsufficient: "timeout vs insufficient material",
};

/** "1–0" and "checkmate · move 4" from Chess.com result codes and the number of plies played. */
export function describeResult(
  white: PlayerSide,
  black: PlayerSide,
  plies: number,
): { score: string; reason: string } {
  const score = white.result === "win" ? "1–0" : black.result === "win" ? "0–1" : "½–½";
  const loser = white.result === "win" ? black : white;
  const reason = REASONS[loser.result] ?? loser.result;
  return { score, reason: plies > 0 ? `${reason} · move ${Math.ceil(plies / 2)}` : reason };
}

const ARTICLE: Record<MoveLabel, string> = {
  book: "a book move",
  best: "the best move",
  good: "a good move",
  inaccuracy: "an inaccuracy",
  mistake: "a mistake",
  blunder: "a blunder",
};

/** Text for the box under the board. `move` is numbered SAN, e.g. "3... Nf6". */
export function moveVerdict(
  move: string,
  label: MoveLabel,
  betterSan: string | null,
  betterEval: string | null,
): { title: string; detail: string | null } {
  const isError = label === "inaccuracy" || label === "mistake" || label === "blunder";
  return {
    title: `${move} is ${ARTICLE[label]}`,
    detail:
      isError && betterSan
        ? `Better was ${betterSan}${betterEval ? ` (${betterEval})` : ""}.`
        : null,
  };
}
