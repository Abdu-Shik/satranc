/** Engine score from the side-to-move's point of view, as UCI reports it. */
export type Score = { cp: number } | { mate: number };

export interface PositionEval {
  depth: number;
  /** White's point of view; mate maps to ±10000. */
  whiteCp: number;
  /** null when the position has no legal moves. */
  bestMoveUci: string | null;
  pv: string[];
}

export type MoveLabel = "book" | "best" | "good" | "inaccuracy" | "mistake" | "blunder";

export const MOVE_LABELS: readonly MoveLabel[] = [
  "book",
  "best",
  "good",
  "inaccuracy",
  "mistake",
  "blunder",
];

export interface MoveReview {
  /** 1-based; odd plies are white moves. */
  ply: number;
  label: MoveLabel;
  accuracy: number;
  /** Drop in the mover's win%, clamped at 0. */
  winDrop: number;
  /** Engine's top move in the position before this move. */
  bestMoveUci: string | null;
}

export interface SideSummary {
  accuracy: number | null;
  counts: Record<MoveLabel, number>;
}
