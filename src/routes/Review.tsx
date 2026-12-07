import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { normalizeUsername, RateLimitedError } from "../chesscom/client";
import { chessCom } from "../chesscom/instance";
import type { GameSummary } from "../chesscom/types";
import { parsePgn } from "../game/tree";
import { getCachedGame, putCachedGame } from "../review/cache";
import { ReviewView } from "../ui/ReviewView";

type Load =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; game: GameSummary };

export function Review() {
  const params = useParams();
  const username = normalizeUsername(params.username ?? "");
  const gameId = params.gameId ?? "";
  const monthHint = useSearchParams()[0].get("m") ?? undefined;
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // A game opened before is read from IndexedDB, so it also works offline.
      let game = await getCachedGame(gameId);
      try {
        game ??= await chessCom.findGame(username, gameId, monthHint);
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof RateLimitedError ? err.message : "Could not reach Chess.com";
        setLoad({ status: "error", message });
        return;
      }
      if (cancelled) return;
      if (!game) {
        setLoad({ status: "error", message: "Game not found" });
        return;
      }
      void putCachedGame(game);
      setLoad({ status: "ready", game });
    })();
    return () => {
      cancelled = true;
    };
  }, [username, gameId, monthHint, attempt]);

  const parsed = useMemo(() => {
    if (load.status !== "ready") return null;
    try {
      return parsePgn(load.game.pgn);
    } catch {
      return "invalid" as const;
    }
  }, [load]);

  const back = (
    <Link to={`/u/${username}`} className="text-sm text-stone-400 hover:text-stone-200">
      ← {username}'s games
    </Link>
  );

  if (load.status === "loading") return <p className="text-stone-400">Loading game…</p>;
  if (load.status === "error")
    return (
      <div>
        {back}
        <p className="mt-4 text-red-400">
          {load.message}
          {load.message !== "Game not found" && (
            <button
              onClick={() => {
                setLoad({ status: "loading" });
                setAttempt((n) => n + 1);
              }}
              className="ml-3 rounded border border-red-400 px-2 py-0.5"
            >
              Retry
            </button>
          )}
        </p>
      </div>
    );
  if (parsed === "invalid" || !parsed)
    return (
      <div>
        {back}
        <p className="mt-4 text-red-400">This game can't review: its moves could not be read.</p>
      </div>
    );
  return (
    <div>
      {back}
      <ReviewView key={load.game.id} game={load.game} username={username} parsed={parsed} />
    </div>
  );
}
