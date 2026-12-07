import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { formatEval } from "../analysis/winrate";
import type { GameSummary } from "../chesscom/types";
import { useEngines } from "../engine/useEngines";
import { useLiveAnalysis } from "../engine/useLiveAnalysis";
import type { MoveNode, parsePgn } from "../game/tree";
import { addMove, deleteNode, uciToSan } from "../game/tree";
import { useReview } from "../review/useReview";
import { Board } from "./Board";
import { EvalBar } from "./EvalBar";
import { EvalGraph } from "./EvalGraph";
import { isError } from "./labels";
import { LivePanel } from "./LivePanel";
import { scoreToWhiteCp } from "../analysis/winrate";
import { MoveList } from "./MoveList";
import { Summary } from "./Summary";

export interface ReviewViewProps {
  game: GameSummary;
  username: string;
  parsed: ReturnType<typeof parsePgn>;
}

function squares(uci: string | null): [string, string] | undefined {
  return uci ? [uci.slice(0, 2), uci.slice(2, 4)] : undefined;
}

export function ReviewView({ game, username, parsed }: ReviewViewProps) {
  const { mainline } = parsed;
  const fens = useMemo(() => mainline.map((n) => n.fen), [mainline]);
  const playedUci = useMemo(() => mainline.slice(1).map((n) => n.uci!), [mainline]);
  const engines = useEngines();
  const review = useReview(game.id, fens, playedUci, engines.review);

  const [current, setCurrent] = useState<MoveNode>(mainline[0]);
  // The move tree is mutable; bump this to re-render after adding or deleting a variation.
  const [, treeChanged] = useReducer((n: number) => n + 1, 0);
  const live = useLiveAnalysis(engines.live, current.fen, true);
  const [orientation, setOrientation] = useState<"white" | "black">(
    game.black.username.toLowerCase() === username ? "black" : "white",
  );

  const goEnd = useCallback(() => {
    let node = current;
    while (node.children[0]) node = node.children[0];
    setCurrent(node);
  }, [current]);

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      if (ev.target instanceof HTMLInputElement || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === "ArrowLeft" && current.parent) setCurrent(current.parent);
      else if (ev.key === "ArrowRight" && current.children[0]) setCurrent(current.children[0]);
      else if (ev.key === "ArrowUp") setCurrent(mainline[0]);
      else if (ev.key === "ArrowDown") goEnd();
      else if (ev.key === "f") setOrientation((o) => (o === "white" ? "black" : "white"));
      else return;
      ev.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, mainline, goEnd]);

  const onMove = useCallback(
    (from: string, to: string) => {
      const before = current.children.length;
      const next = addMove(current, from, to);
      if (!next) return;
      if (current.children.length !== before) treeChanged();
      setCurrent(next);
    },
    [current],
  );

  const onDelete = useCallback(
    (node: MoveNode) => {
      let onDeleted = false;
      for (let n: MoveNode | null = current; n; n = n.parent) if (n === node) onDeleted = true;
      deleteNode(node);
      treeChanged();
      if (onDeleted) setCurrent(node.parent!);
    },
    [current],
  );

  const reviewEval = current.game ? review?.evals[current.ply] : undefined;
  const turn = current.fen.split(" ")[1] === "b" ? "b" : "w";
  const liveCp = live[0] ? scoreToWhiteCp(live[0].score, turn) : undefined;
  const moveReview = current.game && current.ply > 0 ? review?.moves[current.ply - 1] : undefined;
  const before = current.game && current.ply > 0 ? review?.evals[current.ply - 1] : undefined;
  const best = reviewEval?.bestMoveUci ?? live[0]?.pv[0] ?? null;

  let betterText: string | null = null;
  if (
    moveReview &&
    isError(moveReview.label) &&
    moveReview.bestMoveUci &&
    before &&
    current.parent
  ) {
    betterText = `Better was ${uciToSan(current.parent.fen, moveReview.bestMoveUci)} (${formatEval(before.whiteCp)})`;
  }

  return (
    <div
      data-review-pass={review?.pass ?? "none"}
      className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,36rem)_minmax(0,1fr)_16rem]"
    >
      <div>
        {engines.error && (
          <p className="mb-2 rounded bg-red-900/50 px-3 py-2 text-sm text-red-200">
            {engines.error}
          </p>
        )}
        <div className="flex gap-1 sm:gap-2">
          <EvalBar whiteCp={reviewEval?.whiteCp ?? liveCp} orientation={orientation} />
          <div className="flex-1">
            <Board
              fen={current.fen}
              orientation={orientation}
              lastMove={squares(current.uci)}
              arrows={best ? [{ from: best.slice(0, 2), to: best.slice(2, 4) }] : []}
              badge={
                moveReview && current.uci
                  ? { square: current.uci.slice(2, 4), label: moveReview.label }
                  : undefined
              }
              onMove={onMove}
            />
          </div>
        </div>
        <p data-testid="better-move" className="mt-2 min-h-6 text-sm text-stone-300">
          {betterText}
        </p>
      </div>
      <div className="order-3 min-w-0 lg:order-none">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span>
            {game.white.username} ({game.white.rating}) – {game.black.username} ({game.black.rating}
            )
          </span>
          {review && review.pass !== "done" && (
            <span className="rounded bg-stone-700 px-2 py-0.5 text-xs text-stone-300">
              {review.pass === "fast" ? "analysing…" : "refining…"}
            </span>
          )}
        </div>
        <div
          data-testid="move-list"
          className="max-h-[32rem] overflow-y-auto rounded border border-stone-800 p-2"
        >
          <MoveList
            mainline={mainline}
            moves={review?.moves ?? []}
            current={current}
            onSelect={setCurrent}
            onDelete={onDelete}
          />
        </div>
        <div className="mt-3">
          <LivePanel fen={current.fen} lines={live} />
        </div>
      </div>
      <div className="order-2 lg:order-none lg:col-span-2 xl:col-span-1">
        {review && (
          <Summary
            summary={review.summary}
            white={game.white.username}
            black={game.black.username}
          />
        )}
      </div>
      <div className="order-4 lg:order-none lg:col-span-2 xl:col-span-3">
        <EvalGraph
          evals={review?.evals ?? []}
          moves={review?.moves ?? []}
          current={current.game ? current.ply : null}
          onSelect={(ply) => setCurrent(mainline[Math.min(ply, mainline.length - 1)])}
        />
      </div>
    </div>
  );
}
