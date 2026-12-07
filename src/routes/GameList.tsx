import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { normalizeUsername, PlayerNotFoundError, RateLimitedError } from "../chesscom/client";
import { formatTimeControl, opponentOf, outcomeFor } from "../chesscom/format";
import { chessCom } from "../chesscom/instance";
import type { GameSummary } from "../chesscom/types";

const OUTCOME_STYLE = {
  win: "bg-emerald-700",
  loss: "bg-red-800",
  draw: "bg-stone-600",
} as const;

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

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">{username}'s games</h1>
      {archives?.length === 0 && <p className="text-stone-400">No games yet.</p>}
      <ul className="divide-y divide-stone-800 rounded border border-stone-800">
        {games.map((game) => {
          const outcome = outcomeFor(game, username);
          const opponent = opponentOf(game, username);
          return (
            <li key={game.id} data-testid="game-row">
              <Link
                to={`/u/${username}/game/${game.id}?m=${game.month}`}
                className="flex items-center gap-3 px-3 py-2 hover:bg-stone-800"
              >
                <span
                  className={`w-12 rounded px-1 text-center text-xs uppercase ${OUTCOME_STYLE[outcome]}`}
                >
                  {outcome}
                </span>
                <span className="flex-1">
                  vs {opponent.username} <span className="text-stone-400">({opponent.rating})</span>
                </span>
                <span className="w-16 text-sm text-stone-400">
                  {formatTimeControl(game.timeControl)}
                </span>
                <span className="w-24 text-right text-sm text-stone-400">
                  {new Date(game.endTime).toLocaleDateString()}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && <p className="mt-2 text-sm text-stone-500">{hidden} variant games hidden</p>}
      {loading && <p className="mt-4 text-stone-400">Loading…</p>}
      {error && (
        <p className="mt-4 text-red-400">
          {error}{" "}
          <button onClick={retry} className="ml-2 rounded border border-red-400 px-2 py-0.5">
            Retry
          </button>
        </p>
      )}
      {!loading && !error && archives && loadedMonths < archives.length && (
        <button
          onClick={() => loadMonth(archives, loadedMonths)}
          className="mt-4 rounded border border-stone-700 px-3 py-1 hover:bg-stone-800"
        >
          Load older month
        </button>
      )}
    </section>
  );
}
