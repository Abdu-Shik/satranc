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
  /** labels for moves tried in the editor, keyed by node id */
  lineLabels?: Map<number, MoveReview>;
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
      className={`flex h-8.5 items-center gap-1.5 rounded-md px-2.5 text-left text-[15px] font-medium ${
        selected ? "bg-selected" : "hover:bg-hover"
      }`}
    >
      <span>{node.san}</span>
      {style && (
        <span className="text-xs font-extrabold" style={{ color: style.color }} title={style.text}>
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
  labels,
}: {
  start: MoveNode;
  current: MoveNode;
  onSelect(node: MoveNode): void;
  onDelete(node: MoveNode): void;
  labels: Map<number, MoveReview>;
}) {
  const line = lineFrom(start);
  return (
    <div
      data-testid="variation"
      className="my-0.5 ml-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 border-l-2 border-[#3a4540] py-1 pl-3 text-sm text-[#c9d2cd]"
    >
      {line.map((node, i) => (
        <span key={node.id} className="contents">
          <button
            data-testid="var-move"
            data-label={labels.get(node.id)?.label}
            aria-current={node === current ? "true" : undefined}
            onClick={() => onSelect(node)}
            className={`rounded-md px-2 py-0.5 ${node === current ? "bg-selected text-fg" : "hover:bg-hover"}`}
          >
            {movePrefix(node, i === 0)}
            {movePrefix(node, i === 0) && " "}
            {node.san}
            {labels.get(node.id) && (
              <span
                className="ml-1 text-xs font-extrabold"
                style={{ color: LABEL_STYLE[labels.get(node.id)!.label].color }}
                title={LABEL_STYLE[labels.get(node.id)!.label].text}
              >
                {LABEL_STYLE[labels.get(node.id)!.label].symbol}
              </span>
            )}
          </button>
          {node.children.slice(1).map((child) => (
            <Variation
              key={child.id}
              start={child}
              current={current}
              onSelect={onSelect}
              onDelete={onDelete}
              labels={labels}
            />
          ))}
        </span>
      ))}
      <button
        aria-label="Delete variation"
        title="Delete variation"
        onClick={() => onDelete(start)}
        className="text-faint hover:bg-hover ml-auto flex size-8 items-center justify-center rounded-md hover:text-[#ff8a8a]"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}

const NO_LABELS = new Map<number, MoveReview>();

export function MoveList({
  mainline,
  moves,
  current,
  onSelect,
  onDelete,
  lineLabels = NO_LABELS,
}: MoveListProps) {
  const cell = (node: MoveNode | undefined) =>
    node ? (
      <MoveButton
        node={node}
        review={moves[node.ply - 1]}
        selected={node === current}
        onSelect={onSelect}
      />
    ) : (
      <span className="text-faint px-2.5 py-1.5">…</span>
    );

  const variations = (node: MoveNode | undefined) =>
    node
      ? branchesOf(node).map((start) => (
          <div key={start.id} className="col-span-3">
            <Variation
              start={start}
              current={current}
              onSelect={onSelect}
              onDelete={onDelete}
              labels={lineLabels}
            />
          </div>
        ))
      : null;

  return (
    <ol className="grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)] gap-y-0.5">
      {variations(mainline[0])}
      {toRows(mainline.slice(1)).map((row) => (
        <li key={row.no} className="contents">
          <span className="pt-2 pr-2 text-right text-[13px] text-[#6f7c75]">{row.no}.</span>
          {cell(row.white)}
          {cell(row.black)}
          {variations(row.white)}
          {variations(row.black)}
        </li>
      ))}
    </ol>
  );
}
