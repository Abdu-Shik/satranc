import type { MoveReview } from "../analysis/types";
import { lineFrom, movePrefix, toRows } from "../game/rows";
import type { MoveNode } from "../game/tree";
import { LABEL_STYLE } from "./labels";

export interface MoveListProps {
  mainline: MoveNode[];
  moves: (MoveReview | undefined)[];
  current: MoveNode;
  onSelect(node: MoveNode): void;
  onDelete(node: MoveNode): void;
}

function MoveButton({
  node,
  review,
  selected,
  onSelect,
}: {
  node: MoveNode;
  review: MoveReview | undefined;
  selected: boolean;
  onSelect(node: MoveNode): void;
}) {
  const style = review ? LABEL_STYLE[review.label] : undefined;
  return (
    <button
      data-testid="move"
      data-ply={node.ply}
      data-label={review?.label}
      aria-current={selected ? "true" : undefined}
      onClick={() => onSelect(node)}
      className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-left ${
        selected ? "bg-stone-600" : "hover:bg-stone-800"
      }`}
    >
      <span>{node.san}</span>
      {style && (
        <span className="text-xs font-bold" style={{ color: style.color }} title={style.text}>
          {style.symbol}
        </span>
      )}
    </button>
  );
}

/** Variations branching off a game node: every child that is not part of the game. */
function branchesOf(node: MoveNode): MoveNode[] {
  return node.children.filter((c) => !c.game);
}

function Variation({
  start,
  current,
  onSelect,
  onDelete,
}: {
  start: MoveNode;
  current: MoveNode;
  onSelect(node: MoveNode): void;
  onDelete(node: MoveNode): void;
}) {
  const line = lineFrom(start);
  return (
    <div
      data-testid="variation"
      className="my-0.5 ml-4 flex flex-wrap items-center gap-x-1 border-l-2 border-stone-700 pl-2 text-stone-300"
    >
      {line.map((node, i) => (
        <span key={node.id} className="contents">
          <button
            data-testid="var-move"
            aria-current={node === current ? "true" : undefined}
            onClick={() => onSelect(node)}
            className={`rounded px-1 ${node === current ? "bg-stone-600 text-stone-100" : "hover:bg-stone-800"}`}
          >
            {movePrefix(node, i === 0)}
            {movePrefix(node, i === 0) && " "}
            {node.san}
          </button>
          {node.children.slice(1).map((child) => (
            <Variation
              key={child.id}
              start={child}
              current={current}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          ))}
        </span>
      ))}
      <button
        aria-label="Delete variation"
        title="Delete variation"
        onClick={() => onDelete(start)}
        className="ml-1 rounded px-1 text-stone-500 hover:bg-stone-800 hover:text-red-400"
      >
        ✕
      </button>
    </div>
  );
}

export function MoveList({ mainline, moves, current, onSelect, onDelete }: MoveListProps) {
  const cell = (node: MoveNode | undefined) =>
    node ? (
      <MoveButton
        node={node}
        review={moves[node.ply - 1]}
        selected={node === current}
        onSelect={onSelect}
      />
    ) : (
      <span className="px-1.5 text-stone-500">…</span>
    );

  const variations = (node: MoveNode | undefined) =>
    node
      ? branchesOf(node).map((start) => (
          <div key={start.id} className="col-span-3">
            <Variation start={start} current={current} onSelect={onSelect} onDelete={onDelete} />
          </div>
        ))
      : null;

  return (
    <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-y-0.5 text-sm">
      {variations(mainline[0])}
      {toRows(mainline.slice(1)).map((row) => (
        <li key={row.no} className="contents">
          <span className="py-0.5 pr-2 text-right text-stone-500">{row.no}.</span>
          {cell(row.white)}
          {cell(row.black)}
          {variations(row.white)}
          {variations(row.black)}
        </li>
      ))}
    </ol>
  );
}
