import type { MoveLabel } from "../analysis/types";

export const LABEL_STYLE: Record<MoveLabel, { symbol: string; color: string; text: string }> = {
  book: { symbol: "📖", color: "#a8a29e", text: "Book" },
  best: { symbol: "★", color: "#22c55e", text: "Best" },
  good: { symbol: "✓", color: "#84cc16", text: "Good" },
  inaccuracy: { symbol: "?!", color: "#eab308", text: "Inaccuracy" },
  mistake: { symbol: "?", color: "#f97316", text: "Mistake" },
  blunder: { symbol: "??", color: "#ef4444", text: "Blunder" },
};

export function isError(label: MoveLabel | undefined): boolean {
  return label === "inaccuracy" || label === "mistake" || label === "blunder";
}
