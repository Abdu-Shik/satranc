import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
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

  const page = "mx-auto w-full max-w-[1200px] px-1 pt-3 pb-10 sm:px-6 sm:pt-6";
  if (load.status === "loading") return <p className={`${page} text-muted`}>Loading game…</p>;
  if (load.status === "error")
    return (
      <div className={page}>
        <p className="text-[#ff8a8a]">
          {load.message}
          {load.message !== "Game not found" && (
            <button
              onClick={() => {
                setLoad({ status: "loading" });
                setAttempt((n) => n + 1);
              }}
              className="ml-3 rounded-md border border-[#ff8a8a] px-2 py-0.5"
            >
              Retry
            </button>
          )}
        </p>
      </div>
    );
  if (parsed === "invalid" || !parsed)
    return (
      <div className={page}>
        <p className="text-[#ff8a8a]">This game can't review: its moves could not be read.</p>
      </div>
    );
  return (
    <div className={page}>
      <ReviewView key={load.game.id} game={load.game} username={username} parsed={parsed} />
    </div>
  );
}
