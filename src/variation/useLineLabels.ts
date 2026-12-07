import { useEffect, useRef, useState } from "react";
import type { MoveReview } from "../analysis/types";
import { createBrowserEngine } from "../engine/browser";
import type { UciEngine } from "../engine/uci";
import type { MoveNode } from "../game/tree";
import { createLabeler } from "./labeler";
import type { Labeler } from "./labeler";

/** Every move you tried, current line first. */
function triedMoves(root: MoveNode, current: MoveNode): MoveNode[] {
  const out: MoveNode[] = [];
  for (let n: MoveNode | null = current; n; n = n.parent) if (!n.game) out.unshift(n);
  const walk = (node: MoveNode) => {
    for (const child of node.children) {
      if (!child.game && !out.includes(child)) out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
}

/**
 * Labels for moves played in the editor, keyed by node id. A third Stockfish worker starts
 * on the first tried move, so the review and the live lines are never interrupted.
 */
export function useLineLabels(
  root: MoveNode,
  current: MoveNode,
  treeVersion: number,
): Map<number, MoveReview> {
  const [labels, setLabels] = useState<Map<number, MoveReview>>(new Map());
  const started = useRef<Promise<{ engine: UciEngine; labeler: Labeler }> | null>(null);
  const requested = useRef(new Set<number>());

  useEffect(
    () => () => {
      const pending = started.current;
      started.current = null;
      requested.current.clear();
      void pending?.then(
        ({ engine }) => engine.terminate(),
        () => {},
      );
    },
    [],
  );

  useEffect(() => {
    const todo = triedMoves(root, current).filter((n) => !requested.current.has(n.id));
    if (todo.length === 0) return;
    started.current ??= createBrowserEngine().then((engine) => ({
      engine,
      labeler: createLabeler(engine),
    }));
    const pending = started.current;
    for (const node of todo) {
      requested.current.add(node.id);
      void pending
        .then(({ labeler }) => labeler.label(node.parent!.fen, node.fen, node.uci!))
        .then(
          (review) => setLabels((prev) => new Map(prev).set(node.id, review)),
          () => requested.current.delete(node.id),
        );
    }
  }, [root, current, treeVersion]);

  return labels;
}
