import type { SideSummary } from "../analysis/types";
import type { PlayerSide } from "../chesscom/types";

function Swatch({ color }: { color: "white" | "black" }) {
  return (
    <span
      aria-hidden="true"
      className={`size-3.5 flex-none rounded border ${color === "white" ? "border-[#f2f0ea] bg-[#f2f0ea]" : "border-[#56625b] bg-[#1b1b1b]"}`}
    />
  );
}

function Accuracy({
  side,
  summary,
  className = "",
}: {
  side: "white" | "black";
  summary: SideSummary | undefined;
  className?: string;
}) {
  const value = summary?.accuracy;
  return (
    <span
      data-testid={`accuracy-${side}`}
      className={`font-display font-bold tabular-nums ${className}`}
    >
      {value === null || value === undefined ? "—" : `${value.toFixed(1)}%`}
    </span>
  );
}

export interface PlayersProps {
  white: PlayerSide;
  black: PlayerSide;
  summary: { white: SideSummary; black: SideSummary } | undefined;
  result: { score: string; reason: string };
}

/** Desktop: both players and their accuracy in one bar. */
export function PlayersBar({ white, black, summary, result }: PlayersProps) {
  return (
    <section
      aria-label="Players"
      className="bg-chip border-line grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 rounded-xl border px-5 py-3.5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Swatch color="white" />
        <span className="truncate font-semibold">{white.username}</span>
        <span className="text-faint text-sm">{white.rating}</span>
        <Accuracy side="white" summary={summary?.white} className="ml-auto text-[26px]" />
      </div>
      <div className="text-muted px-3 text-center text-[13px] leading-snug">
        {result.score}
        <br />
        {result.reason}
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <Accuracy side="black" summary={summary?.black} className="text-[26px]" />
        <span className="text-faint ml-auto text-sm">{black.rating}</span>
        <span className="truncate font-semibold">{black.username}</span>
        <Swatch color="black" />
      </div>
    </section>
  );
}

/** Phone: one player above or below the board. */
export function PlayerStrip({
  color,
  player,
  summary,
}: {
  color: "white" | "black";
  player: PlayerSide;
  summary: SideSummary | undefined;
}) {
  return (
    <div className="flex items-center gap-2 px-3 text-sm">
      <Swatch color={color} />
      <span className="truncate font-semibold">{player.username}</span>
      <span className="text-faint">{player.rating}</span>
      <Accuracy side={color} summary={summary} className="ml-auto text-lg" />
    </div>
  );
}
