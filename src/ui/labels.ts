import type { MoveLabel } from "../analysis/types";

export const LABEL_STYLE: Record<MoveLabel, { symbol: string; color: string; text: string }> = {
  book: { symbol: "B", color: "#c2ae8f", text: "Book" },
  best: { symbol: "★", color: "#3ddc97", text: "Best" },
  good: { symbol: "✓", color: "#9bd36a", text: "Good" },
  inaccuracy: { symbol: "?!", color: "#f5d76e", text: "Inaccuracy" },
  mistake: { symbol: "?", color: "#ff9f43", text: "Mistake" },
  blunder: { symbol: "??", color: "#ff6b6b", text: "Blunder" },
};

export function isError(label: MoveLabel | undefined): boolean {
  return label === "inaccuracy" || label === "mistake" || label === "blunder";
}
