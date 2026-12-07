import "@lichess-org/chessground/assets/chessground.base.css";
import "@lichess-org/chessground/assets/chessground.brown.css";
import "@lichess-org/chessground/assets/chessground.cburnett.css";
import { Chessground } from "@lichess-org/chessground";
import type { Api } from "@lichess-org/chessground/api";
import type { DrawShape } from "@lichess-org/chessground/draw";
import type { Key } from "@lichess-org/chessground/types";
import { Chess } from "chess.js";
import type { Square } from "chess.js";
import { useEffect, useRef } from "react";
import type { MoveLabel } from "../analysis/types";
import { LABEL_STYLE } from "./labels";

export interface BoardProps {
  fen: string;
  orientation: "white" | "black";
  lastMove?: [string, string];
  arrows: { from: string; to: string }[];
  badge?: { square: string; label: MoveLabel };
  onMove(from: string, to: string): void;
}

function legalDests(chess: Chess): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from as Key) ?? [];
    list.push(m.to as Key);
    dests.set(m.from as Key, list);
  }
  return dests;
}

export function Board(props: BoardProps) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const latest = useRef(props);

  // Pushes the latest props into chessground. Also used after a drag, so a move the
  // parent rejects snaps back to the current position.
  const sync = useRef(() => {
    const p = latest.current;
    const chess = new Chess(p.fen);
    const turn = chess.turn() === "w" ? "white" : "black";
    const shapes: DrawShape[] = p.arrows.map((a) => ({
      orig: a.from as Key,
      dest: a.to as Key,
      brush: "green",
    }));
    if (p.badge) {
      const style = LABEL_STYLE[p.badge.label];
      shapes.push({
        orig: p.badge.square as Key,
        label: { text: style.symbol, fill: style.color },
      });
    }
    api.current?.set({
      fen: p.fen,
      orientation: p.orientation,
      turnColor: turn,
      check: chess.inCheck(),
      lastMove: p.lastMove as Key[] | undefined,
      movable: { free: false, color: turn, dests: legalDests(chess) },
      drawable: { autoShapes: shapes },
    });
  });

  useEffect(() => {
    latest.current = props;
    sync.current();
  });

  useEffect(() => {
    api.current = Chessground(el.current!, {
      coordinates: true,
      movable: {
        free: false,
        events: {
          after: (from, to) => {
            latest.current.onMove(from as Square, to as Square);
            setTimeout(() => sync.current());
          },
        },
      },
    });
    sync.current();
    return () => {
      api.current?.destroy();
      api.current = null;
    };
  }, []);

  // chessground caches the board's screen position and only refreshes it on window resize
  // or scroll. Re-measure on every press, so content appearing above the board after load
  // can't make a drag land on the wrong square. Capture phase runs before chessground's own.
  return (
    <div
      ref={el}
      className="aspect-square w-full"
      onPointerDownCapture={() => api.current?.state.dom.bounds.clear()}
      onMouseDownCapture={() => api.current?.state.dom.bounds.clear()}
      onTouchStartCapture={() => api.current?.state.dom.bounds.clear()}
    />
  );
}
