import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Outlet, useMatch, useNavigate } from "react-router";
import { normalizeUsername } from "../chesscom/client";
import { Logo } from "./Logo";

function HeaderSearch({ username }: { username: string }) {
  const navigate = useNavigate();
  const [name, setName] = useState(username);
  function submit(ev: FormEvent) {
    ev.preventDefault();
    const next = normalizeUsername(name);
    if (next) navigate(`/u/${encodeURIComponent(next)}`);
  }
  return (
    <form onSubmit={submit} className="flex gap-1.5">
      <label htmlFor="header-username" className="sr-only">
        Chess.com username
      </label>
      <input
        id="header-username"
        value={name}
        onChange={(ev) => setName(ev.target.value)}
        autoComplete="off"
        className="bg-raised border-line-strong h-10 w-40 rounded-lg border px-3 text-sm font-medium outline-none focus:border-accent sm:w-52"
      />
      <button
        type="submit"
        className="h-10 rounded-lg bg-[#26302b] px-3.5 text-sm font-semibold hover:bg-[#2e3a34]"
      >
        Go
      </button>
    </form>
  );
}

export function Layout() {
  const list = useMatch("/u/:username");
  const game = useMatch("/u/:username/game/:gameId");

  let right = (
    <span className="text-muted hidden text-sm sm:inline">
      Free game review · Stockfish in your browser
    </span>
  );
  if (list)
    right = <HeaderSearch key={list.params.username} username={list.params.username ?? ""} />;
  if (game)
    right = (
      <Link to={`/u/${game.params.username}`} className="text-soft text-sm hover:text-white">
        ← {game.params.username}'s games
      </Link>
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-line flex flex-wrap items-center justify-between gap-4 border-b px-4 py-3.5 sm:px-8">
        <Logo />
        {right}
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
