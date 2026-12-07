import { Link, Outlet } from "react-router";

export function Layout() {
  return (
    <div className="min-h-screen bg-stone-900 text-stone-100">
      <header className="border-b border-stone-800 px-4 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight">
          satranc
        </Link>
      </header>
      <main className="mx-auto max-w-7xl px-1 py-3 sm:p-4">
        <Outlet />
      </main>
    </div>
  );
}
