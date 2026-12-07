import { Chess } from "chess.js";

export interface MoveNode {
  id: number;
  fen: string;
  ply: number;
  /** null on the root */
  san: string | null;
  /** null on the root */
  uci: string | null;
  /** true for nodes that are part of the played game */
  game: boolean;
  parent: MoveNode | null;
  /** children[0] continues the line; for game nodes it is the next game move */
  children: MoveNode[];
}

export class PgnError extends Error {
  override name = "PgnError";
}

let nextId = 1;

function makeNode(
  fen: string,
  parent: MoveNode | null,
  san: string | null,
  uci: string | null,
  game: boolean,
): MoveNode {
  return {
    id: nextId++,
    fen,
    ply: parent ? parent.ply + 1 : 0,
    san,
    uci,
    game,
    parent,
    children: [],
  };
}

export function parsePgn(pgn: string): {
  root: MoveNode;
  mainline: MoveNode[];
  headers: Record<string, string>;
} {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (err) {
    throw new PgnError(err instanceof Error ? err.message : String(err));
  }
  const headers = chess.getHeaders();
  const moves = chess.history({ verbose: true });
  const startFen = moves.length > 0 ? moves[0].before : chess.fen();

  const root = makeNode(startFen, null, null, null, true);
  const mainline = [root];
  let current = root;
  for (const move of moves) {
    const child = makeNode(move.after, current, move.san, move.lan, true);
    current.children.push(child);
    mainline.push(child);
    current = child;
  }
  return { root, mainline, headers };
}

/** Plays from→to on node's position. Auto-queens. Returns the existing child for the same move. */
export function addMove(node: MoveNode, from: string, to: string): MoveNode | null {
  const chess = new Chess(node.fen);
  let move;
  try {
    move = chess.move({ from, to, promotion: "q" });
  } catch {
    return null;
  }
  const existing = node.children.find((c) => c.uci === move.lan);
  if (existing) return existing;
  const child = makeNode(move.after, node, move.san, move.lan, false);
  node.children.push(child);
  return child;
}

export function deleteNode(node: MoveNode): void {
  if (!node.parent || node.game) {
    throw new Error("cannot delete a move of the game");
  }
  const siblings = node.parent.children;
  siblings.splice(siblings.indexOf(node), 1);
}

export function isMainline(node: MoveNode): boolean {
  return node.game;
}

export function pathTo(node: MoveNode): MoveNode[] {
  const path: MoveNode[] = [];
  for (let n: MoveNode | null = node; n; n = n.parent) path.push(n);
  return path.reverse();
}

export function uciToSan(fen: string, uci: string): string {
  const chess = new Chess(fen);
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
}
