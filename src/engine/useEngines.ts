import { useEffect, useState } from "react";
import { createBrowserEngine } from "./browser";
import type { UciEngine } from "./uci";

export interface Engines {
  review: UciEngine | null;
  live: UciEngine | null;
  error: string | null;
}

/** Two Stockfish workers: one for the game review, one for the live editor. */
export function useEngines(): Engines {
  const [engines, setEngines] = useState<Engines>({ review: null, live: null, error: null });

  useEffect(() => {
    let cancelled = false;
    const started: UciEngine[] = [];
    void Promise.allSettled([createBrowserEngine(), createBrowserEngine()]).then((results) => {
      for (const r of results) if (r.status === "fulfilled") started.push(r.value);
      if (cancelled) {
        started.forEach((e) => e.terminate());
        return;
      }
      const [review, live] = results;
      if (review.status === "rejected" || live.status === "rejected") {
        started.forEach((e) => e.terminate());
        setEngines({
          review: null,
          live: null,
          error: "Engine failed to load — analysis unavailable",
        });
        return;
      }
      setEngines({ review: review.value, live: live.value, error: null });
    });
    return () => {
      cancelled = true;
      started.forEach((e) => e.terminate());
    };
  }, []);

  return engines;
}
