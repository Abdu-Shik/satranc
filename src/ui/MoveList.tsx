import type { MoveReview } from "../analysis/types";
import type { MoveNode } from "../game/tree";
import { LABEL_STYLE } from "./labels";

export interface MoveListProps {
  mainline: MoveNode[];
  moves: (MoveReview | undefined)[];
  current: MoveNode;
  onSelect(node: MoveNode): void;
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

interface Row {
  no: number;
  white?: MoveNode;
  black?: MoveNode;
}

/** Groups a line of moves into numbered rows; a line may start with black to move. */
export function toRows(line: MoveNode[]): Row[] {
  const rows: Row[] = [];
  for (const node of line) {
    const [, side, , , , fullmove] = node.parent!.fen.split(" ");
    const no = Number(fullmove) || 1;
    if (side === "w") rows.push({ no, white: node });
    else if (rows.at(-1)?.no === no && !rows.at(-1)!.black) rows.at(-1)!.black = node;
    else rows.push({ no, black: node });
  }
  return rows;
}

export function MoveList({ mainline, moves, current, onSelect }: MoveListProps) {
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

  return (
    <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-y-0.5 text-sm">
      {toRows(mainline.slice(1)).map((row) => (
        <li key={row.no} className="contents">
          <span className="py-0.5 pr-2 text-right text-stone-500">{row.no}.</span>
          {cell(row.white)}
          {cell(row.black)}
        </li>
      ))}
    </ol>
  );
}
