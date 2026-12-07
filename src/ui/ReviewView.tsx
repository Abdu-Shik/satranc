import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { formatEval, scoreToWhiteCp } from "../analysis/winrate";
import type { GameSummary } from "../chesscom/types";
import { useEngines } from "../engine/useEngines";
import { useLiveAnalysis } from "../engine/useLiveAnalysis";
import type { MoveNode, parsePgn } from "../game/tree";
import { addMove, deleteNode, uciToSan } from "../game/tree";
import { useReview } from "../review/useReview";
import { Board } from "./Board";
import { EvalBar } from "./EvalBar";
import { EvalGraph } from "./EvalGraph";
import { movePrefix } from "../game/rows";
import { describeResult, moveVerdict } from "../review/describe";
import { LabelCounts } from "./LabelCounts";
import { LivePanel } from "./LivePanel";
import { MoveList } from "./MoveList";
import { NavButtons } from "./NavButtons";
import type { NavActions } from "./NavButtons";
import { PlayersBar, PlayerStrip } from "./Players";
import { useMediaQuery } from "./useMediaQuery";
import { Verdict } from "./Verdict";
import { useLineLabels } from "../variation/useLineLabels";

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
  const [treeVersion, treeChanged] = useReducer((n: number) => n + 1, 0);
  const lineLabels = useLineLabels(parsed.root, current, treeVersion);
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
  const moveReview =
    current.game && current.ply > 0
      ? review?.moves[current.ply - 1]
      : current.game
        ? undefined
        : lineLabels.get(current.id);
  // the game move your line branched from; null while on the game itself
  let branchPoint: MoveNode | null = null;
  if (!current.game) {
    let n: MoveNode | null = current;
    while (n && !n.game) n = n.parent;
    branchPoint = n;
  }
  const before = current.game && current.ply > 0 ? review?.evals[current.ply - 1] : undefined;
  const best = reviewEval?.bestMoveUci ?? live[0]?.pv[0] ?? null;

  let verdict = null;
  if (moveReview && current.parent && current.san) {
    const better = moveReview.bestMoveUci
      ? uciToSan(current.parent.fen, moveReview.bestMoveUci)
      : null;
    const text = moveVerdict(
      `${movePrefix(current, true)} ${current.san}`,
      moveReview.label,
      better,
      before ? formatEval(before.whiteCp) : null,
    );
    verdict = <Verdict label={moveReview.label} title={text.title} detail={text.detail} />;
  }

  const desktop = useMediaQuery("(min-width: 1024px)");
  const result = describeResult(game.white, game.black, mainline.length - 1);
  const nav: NavActions = {
    first: () => setCurrent(mainline[0]),
    prev: () => current.parent && setCurrent(current.parent),
    next: () => current.children[0] && setCurrent(current.children[0]),
    last: goEnd,
    flip: () => setOrientation((o) => (o === "white" ? "black" : "white")),
  };

  const exploring = branchPoint && (
    <div
      data-testid="exploring"
      className="border-line bg-raised flex items-center justify-between gap-3 rounded-lg border px-3 py-1.5 text-sm"
    >
      <span className="text-soft">Exploring your line</span>
      <button
        onClick={() => setCurrent(branchPoint)}
        className="bg-accent text-accent-ink rounded-md px-2.5 py-1 text-xs font-semibold"
      >
        Back to game
      </button>
    </div>
  );
  const boardEl = (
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
  );
  const board = (
    <div data-exploring={branchPoint ? "true" : undefined} className="board-frame">
      {boardEl}
    </div>
  );
  const evalCp = reviewEval?.whiteCp ?? liveCp;
  const status = review && review.pass !== "done" && (
    <span className="bg-raised text-soft rounded-md px-2 py-0.5 text-xs">
      {review.pass === "fast" ? "analysing…" : "refining…"}
    </span>
  );
  const banner = engines.error && (
    <p className="rounded-lg bg-[#3a1a1c] px-3 py-2 text-sm text-[#ffc9c9]">{engines.error}</p>
  );
  const moveList = (
    <div
      data-testid="move-list"
      className="border-line bg-panel max-h-[28rem] overflow-y-auto rounded-xl border p-2"
    >
      <MoveList
        mainline={mainline}
        moves={review?.moves ?? []}
        current={current}
        onSelect={setCurrent}
        onDelete={onDelete}
        lineLabels={lineLabels}
      />
    </div>
  );
  const graph = (
    <EvalGraph
      evals={review?.evals ?? []}
      moves={review?.moves ?? []}
      current={current.game ? current.ply : null}
      onSelect={(ply) => setCurrent(mainline[Math.min(ply, mainline.length - 1)])}
    />
  );
  const pass = review?.pass ?? "none";

  if (!desktop) {
    const top = orientation === "white" ? "black" : "white";
    const bottom = orientation === "white" ? "white" : "black";
    return (
      <div data-review-pass={pass} className="flex flex-col gap-2.5 pb-20">
        {banner}
        <PlayerStrip color={top} player={game[top]} summary={review?.summary[top]} />
        <div className="px-0.5">{board}</div>
        <div className="px-0.5">
          <EvalBar whiteCp={evalCp} orientation={orientation} direction="horizontal" />
        </div>
        <PlayerStrip color={bottom} player={game[bottom]} summary={review?.summary[bottom]} />
        <div className="flex flex-col gap-2.5 px-2">
          {exploring}
          {verdict}
          {status && <div>{status}</div>}
          <LivePanel fen={current.fen} lines={live} />
          {moveList}
          {review && <LabelCounts summary={review.summary} />}
          {graph}
        </div>
        <nav
          aria-label="Move navigation"
          className="bg-ink border-line fixed inset-x-0 bottom-0 z-10 border-t px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
        >
          <NavButtons actions={nav} withFlip />
        </nav>
      </div>
    );
  }

  return (
    <div data-review-pass={pass} className="flex flex-col gap-5">
      <PlayersBar white={game.white} black={game.black} summary={review?.summary} result={result} />
      {banner}
      <div className="flex flex-wrap items-start gap-6">
        <section aria-label="Board" className="flex max-w-[584px] flex-[1_1_520px] flex-col gap-3">
          <div className="flex gap-2">
            <EvalBar whiteCp={evalCp} orientation={orientation} />
            <div className="flex-1">{board}</div>
          </div>
          <div className="flex flex-col gap-3 pl-6">
            <NavButtons actions={nav} withFlip />
            {exploring}
            {verdict}
          </div>
        </section>
        <section
          aria-label="Moves and engine"
          className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5"
        >
          {status && <div className="flex justify-end">{status}</div>}
          {review && <LabelCounts summary={review.summary} />}
          <LivePanel fen={current.fen} lines={live} />
          {moveList}
        </section>
      </div>
      {graph}
    </div>
  );
}
