import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { normalizeUsername, PlayerNotFoundError, RateLimitedError } from "../chesscom/client";
import {
  filterByTimeClass,
  formatMonth,
  formatTimeControl,
  opponentOf,
  outcomeFor,
  TIME_CLASSES,
  timeClassLabel,
} from "../chesscom/format";
import type { TimeFilter } from "../chesscom/format";
import { addRecent } from "../home/recent";
import { listReviewedIds } from "../review/cache";
import { chessCom } from "../chesscom/instance";
import type { GameSummary } from "../chesscom/types";

const OUTCOME = {
  win: { text: "W", className: "bg-[#1d4d36] text-[#9ff0c6]", label: "Win" },
  loss: { text: "L", className: "bg-[#4a1f22] text-[#ffb3b3]", label: "Loss" },
  draw: { text: "D", className: "bg-[#2c3430] text-[#cfd8d3]", label: "Draw" },
} as const;

const SHORT_DATE = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

/** Keyed by username so switching players starts from fresh state. */
export function GameList() {
  const username = normalizeUsername(useParams().username ?? "");
  return <PlayerGames key={username} username={username} />;
}

function PlayerGames({ username }: { username: string }) {
  const navigate = useNavigate();
  const [archives, setArchives] = useState<string[] | null>(null);
  const [loadedMonths, setLoadedMonths] = useState(0);
  const [games, setGames] = useState<GameSummary[]>([]);
  const [hidden, setHidden] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TimeFilter>("all");
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  // Bumped on every (re)start; results from an older run are dropped (StrictMode, username change).
  const run = useRef(0);

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof PlayerNotFoundError) {
        navigate("/", { replace: true, state: { error: err.message } });
        return;
      }
      setError(err instanceof RateLimitedError ? err.message : "Could not reach Chess.com");
    },
    [navigate],
  );

  const loadMonth = useCallback(
    async (list: string[], index: number) => {
      const token = run.current;
      setLoading(true);
      setError(null);
      try {
        const month = await chessCom.getMonthGames(list[index]);
        if (token !== run.current) return;
        setGames((prev) => [...prev, ...month.games]);
        setHidden((prev) => prev + month.hiddenVariants);
        setLoadedMonths(index + 1);
      } catch (err) {
        if (token === run.current) fail(err);
      } finally {
        if (token === run.current) setLoading(false);
      }
    },
    [fail],
  );

  const start = useCallback(async () => {
    const token = ++run.current;
    try {
      const list = await chessCom.getArchives(username);
      if (token !== run.current) return;
      addRecent(username);
      setArchives(list);
      if (list.length > 0) await loadMonth(list, 0);
    } catch (err) {
      if (token === run.current) fail(err);
    } finally {
      if (token === run.current) setLoading(false);
    }
  }, [username, loadMonth, fail]);

  useEffect(() => {
    // start() only sets state after awaiting the network, not synchronously.
    // oxlint-disable-next-line react/set-state-in-effect
    void start();
  }, [start]);

  function retry() {
    if (archives) return loadMonth(archives, loadedMonths);
    setLoading(true);
    setError(null);
    return start();
  }

  useEffect(() => {
    let cancelled = false;
    void listReviewedIds().then((ids) => !cancelled && setReviewed(ids));
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = filterByTimeClass(games, filter);
  const months: { month: string; games: GameSummary[] }[] = [];
  for (const game of shown) {
    const last = months.at(-1);
    if (last?.month === game.month) last.games.push(game);
    else months.push({ month: game.month, games: [game] });
  }
  const nextMonth = archives && loadedMonths < archives.length ? archives[loadedMonths] : null;
  const nextLabel = nextMonth ? formatMonth(nextMonth.split("/").slice(-2).join("-")) : "";

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-5 px-3 pt-8 pb-12 sm:px-6">
      <section className="flex items-center gap-4">
        <div
          aria-hidden="true"
          className="font-display text-accent flex size-14 items-center justify-center rounded-[14px] bg-[#1f2a25] text-2xl font-bold uppercase"
        >
          {username.charAt(0)}
        </div>
        <div className="flex flex-col gap-0.5">
          <h1 className="font-display text-3xl font-bold tracking-tight">{username}</h1>
          <span className="text-muted text-sm">
            {games.length} games loaded · pick one to review
          </span>
        </div>
      </section>

      <div role="group" aria-label="Time control" className="flex flex-wrap gap-2">
        {(["all", ...TIME_CLASSES] as const).map((tc) => (
          <button
            key={tc}
            type="button"
            aria-pressed={filter === tc}
            onClick={() => setFilter(tc)}
            className={`h-9 rounded-full border px-3.5 text-sm font-medium ${
              filter === tc
                ? "bg-accent border-accent text-accent-ink"
                : "border-line-strong text-[#d3dbd6] hover:bg-raised"
            }`}
          >
            {tc === "all" ? "All" : timeClassLabel(tc)}
          </button>
        ))}
      </div>

      {archives?.length === 0 && <p className="text-muted">No games yet.</p>}
      {archives && archives.length > 0 && !loading && shown.length === 0 && games.length > 0 && (
        <p className="text-muted">No {timeClassLabel(filter)} games in the loaded months.</p>
      )}

      {months.map(({ month, games: monthGames }) => (
        <section key={month} className="flex flex-col gap-2">
          <h2 className="text-faint text-xs font-semibold tracking-[0.08em] uppercase">
            {formatMonth(month)}
          </h2>
          <ul className="border-line bg-panel divide-y divide-[#1f2723] overflow-hidden rounded-xl border">
            {monthGames.map((game) => {
              const outcome = OUTCOME[outcomeFor(game, username)];
              const opponent = opponentOf(game, username);
              const white = game.white.username.toLowerCase() === username;
              const tc = `${timeClassLabel(game.timeClass)} · ${formatTimeControl(game.timeControl)}`;
              const isReviewed = reviewed.has(game.id);
              return (
                <li key={game.id} data-testid="game-row">
                  <Link
                    to={`/u/${username}/game/${game.id}?m=${game.month}`}
                    className="grid min-h-15 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 hover:bg-[#18201c] sm:grid-cols-[44px_minmax(0,1fr)_120px_76px_64px_20px]"
                  >
                    <span
                      title={outcome.label}
                      className={`flex h-7 w-9 items-center justify-center rounded-md text-[13px] font-bold ${outcome.className}`}
                    >
                      {outcome.text}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          title={white ? "You played white" : "You played black"}
                          className={`size-3 flex-none rounded-[3px] border border-[#56625b] ${white ? "bg-[#f2f0ea]" : "bg-[#1b1b1b]"}`}
                        />
                        <span className="truncate font-medium">{opponent.username}</span>
                        <span className="text-faint text-[13px]">{opponent.rating}</span>
                      </span>
                      <span className="text-faint text-xs sm:hidden">
                        {tc}
                        {isReviewed && (
                          <span className="text-accent font-semibold"> · Reviewed</span>
                        )}
                      </span>
                    </span>
                    <span className="text-soft hidden text-[13px] sm:block">{tc}</span>
                    <span className="text-accent hidden text-xs font-semibold sm:block">
                      {isReviewed ? "Reviewed" : ""}
                    </span>
                    <span className="text-faint text-right text-[13px]">
                      {SHORT_DATE.format(game.endTime)}
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#6b7770"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                      className="hidden sm:block"
                    >
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {hidden > 0 && (
        <p className="text-faint -mt-2 text-[13px]">
          {hidden} variant {hidden === 1 ? "game" : "games"} hidden
        </p>
      )}
      {loading && <p className="text-muted">Loading…</p>}
      {error && (
        <p className="text-[#ff8a8a]">
          {error}
          <button onClick={retry} className="ml-3 rounded-md border border-[#ff8a8a] px-2 py-0.5">
            Retry
          </button>
        </p>
      )}
      {!loading && !error && archives && nextMonth && (
        <button
          onClick={() => loadMonth(archives, loadedMonths)}
          className="border-line-strong hover:bg-raised h-10.5 self-center rounded-[10px] border px-5 text-sm font-medium"
        >
          Load {nextLabel}
        </button>
      )}
    </div>
  );
}
