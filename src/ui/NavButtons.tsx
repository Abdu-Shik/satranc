const ICONS = {
  first: "M6 5v14M18 6l-7 6 7 6",
  prev: "M15 6l-6 6 6 6",
  next: "M9 6l6 6-6 6",
  last: "M18 5v14M6 6l7 6-7 6",
  flip: "M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3",
} as const;

export interface NavActions {
  first(): void;
  prev(): void;
  next(): void;
  last(): void;
  flip(): void;
}

function NavButton({
  label,
  icon,
  onClick,
  wide,
}: {
  label: string;
  icon: keyof typeof ICONS;
  onClick(): void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`bg-raised border-line hover:bg-[#26302b] flex h-11 items-center justify-center rounded-lg border ${wide ? "flex-1" : "w-13"}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}

export function NavButtons({ actions, withFlip }: { actions: NavActions; withFlip: boolean }) {
  return (
    <div className="flex gap-1.5">
      <NavButton label="First move" icon="first" onClick={actions.first} wide />
      <NavButton label="Previous move" icon="prev" onClick={actions.prev} wide />
      <NavButton label="Next move" icon="next" onClick={actions.next} wide />
      <NavButton label="Last move" icon="last" onClick={actions.last} wide />
      {withFlip && <NavButton label="Flip board" icon="flip" onClick={actions.flip} />}
    </div>
  );
}

export function FlipButton({ onClick }: { onClick(): void }) {
  return <NavButton label="Flip board" icon="flip" onClick={onClick} />;
}
