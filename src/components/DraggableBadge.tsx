export default function DraggableBadge({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <span className="absolute right-6 top-6 rounded-full border-2 border-[var(--line)] bg-[var(--badge-bg)] px-4 py-2.5 font-sans text-[11px] font-extrabold tracking-wide text-[var(--badge-ink)] shadow-[3px_3px_0_var(--line)] sm:right-28 lg:right-52">
        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />
        {text}
      </span>
    </div>
  );
}
