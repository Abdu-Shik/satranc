import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { normalizeUsername } from "../chesscom/client";
import { getRecent } from "../home/recent";

const FEATURES = [
  ["Labels", "Best, inaccuracy, mistake, blunder: per move."],
  ["Accuracy", "One score per side, plus the eval graph."],
  ["Your lines", "Drag a piece to explore what else was possible."],
] as const;

export function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const error = (location.state as { error?: string } | null)?.error;
  const [name, setName] = useState("");
  const [recent] = useState(() => getRecent());

  function submit(ev: FormEvent) {
    ev.preventDefault();
    const username = normalizeUsername(name);
    if (username) navigate(`/u/${encodeURIComponent(username)}`);
  }

  return (
    <>
      <section className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[560px] flex-col gap-7">
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl">
              See where your games turned.
            </h1>
            <p className="text-soft text-[17px] leading-normal">
              Enter your Chess.com username. Every move gets a label, and you can try your own lines
              on the board.
            </p>
          </div>

          <form onSubmit={submit} className="flex flex-wrap gap-2">
            <label htmlFor="username" className="sr-only">
              Chess.com username
            </label>
            <input
              id="username"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              placeholder="Chess.com username"
              autoComplete="off"
              className="bg-raised border-line-strong placeholder:text-faint h-13 min-w-0 flex-[1_1_260px] rounded-[10px] border px-4 text-base font-medium outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="bg-accent text-accent-ink inline-flex h-13 items-center gap-2 rounded-[10px] px-5.5 text-base font-semibold hover:brightness-110"
            >
              Show games
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
          {error && <p className="-mt-3 text-[#ff8a8a]">{error}</p>}

          {recent.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <span className="text-faint text-xs font-semibold tracking-[0.08em] uppercase">
                Recent
              </span>
              <div className="flex flex-wrap gap-2">
                {recent.map((u) => (
                  <Link
                    key={u}
                    to={`/u/${encodeURIComponent(u)}`}
                    className="bg-chip border-line rounded-full border px-3.5 py-2 text-sm hover:border-line-strong"
                  >
                    {u}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <ul className="border-line mt-2 grid grid-cols-1 gap-4 border-t pt-5 sm:grid-cols-3">
            {FEATURES.map(([title, text]) => (
              <li key={title} className="flex flex-col gap-1">
                <span className="font-display text-[15px] font-semibold">{title}</span>
                <span className="text-muted text-[13px] leading-snug">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <footer className="border-line text-faint border-t px-4 py-4 text-xs sm:px-8">
        Games from the public Chess.com API · Analysis by Stockfish · GPL-3.0
      </footer>
    </>
  );
}
