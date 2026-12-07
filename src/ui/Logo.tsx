import { Link } from "react-router";

export function Logo() {
  return (
    <Link
      to="/"
      className="font-display flex items-center gap-2.5 text-xl font-bold tracking-tight"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        className="stroke-accent"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 4h6M12 4v4M8 8h8l-1 5H9z" />
        <path d="M9 13l-2 7h10l-2-7" />
      </svg>
      satranc
    </Link>
  );
}
