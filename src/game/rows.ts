import type { MoveNode } from "./tree";

export interface Row {
  no: number;
  white?: MoveNode;
  black?: MoveNode;
}

function sideAndNumber(node: MoveNode): { side: "w" | "b"; no: number } {
  const [, side, , , , fullmove] = node.parent!.fen.split(" ");
  return { side: side === "b" ? "b" : "w", no: Number(fullmove) || 1 };
}

/** Groups a line of moves into numbered rows; a line may start with black to move. */
export function toRows(line: MoveNode[]): Row[] {
  const rows: Row[] = [];
  for (const node of line) {
    const { side, no } = sideAndNumber(node);
    const last = rows.at(-1);
    if (side === "w") rows.push({ no, white: node });
    else if (last?.no === no && !last.black) last.black = node;
    else rows.push({ no, black: node });
  }
  return rows;
}

/** Move-number prefix for a move shown inline: "4." for white, "3..." for black when it starts a line. */
export function movePrefix(node: MoveNode, startsLine: boolean): string {
  const { side, no } = sideAndNumber(node);
  if (side === "w") return `${no}.`;
  return startsLine ? `${no}...` : "";
}

/** node followed by its first-child chain. */
export function lineFrom(node: MoveNode): MoveNode[] {
  const line = [node];
  while (line.at(-1)!.children[0]) line.push(line.at(-1)!.children[0]);
  return line;
}
