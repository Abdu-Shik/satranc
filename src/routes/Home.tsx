import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { normalizeUsername } from "../chesscom/client";

export function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const error = (location.state as { error?: string } | null)?.error;
  const [name, setName] = useState("");

  function submit(ev: FormEvent) {
    ev.preventDefault();
    const username = normalizeUsername(name);
    if (username) navigate(`/u/${encodeURIComponent(username)}`);
  }

  return (
    <section className="mx-auto mt-16 max-w-md">
      <h1 className="mb-2 text-3xl font-bold">Review your Chess.com games</h1>
      <p className="mb-6 text-stone-400">
        Stockfish runs in your browser: every move gets a label, and you can try your own lines.
      </p>
      <form onSubmit={submit} className="flex gap-2">
        <label className="sr-only" htmlFor="username">
          Chess.com username
        </label>
        <input
          id="username"
          value={name}
          onChange={(ev) => setName(ev.target.value)}
          placeholder="Chess.com username"
          autoComplete="off"
          className="flex-1 rounded border border-stone-700 bg-stone-800 px-3 py-2 outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="rounded bg-emerald-600 px-4 py-2 font-semibold hover:bg-emerald-500"
        >
          Show games
        </button>
      </form>
      {error && <p className="mt-4 text-red-400">{error}</p>}
    </section>
  );
}
