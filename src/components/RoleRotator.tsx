"use client";

import { useEffect, useState } from "react";
import { fallbackRoles } from "@/data/content";

export default function RoleRotator({ roles }: { roles?: string[] }) {
  const list = roles ?? fallbackRoles;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % list.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [list.length]);

  if (list.length === 0) return null;

  return (
    <div className="rise rise-3 relative z-10 mt-6 inline-flex w-fit items-center gap-2.5 self-start rounded-full bg-[var(--pill-bg)] px-4 py-3 font-mono text-[13px] text-[var(--pill-ink)] shadow-[4px_4px_0_var(--shadow-soft)]">
      <span aria-hidden="true">&gt;</span>
      <strong className="font-bold">
        {list[index % list.length]}
      </strong>
      <span className="cursor-blink inline-block h-[5px] w-[22px] bg-[var(--pill-ink)]" aria-hidden="true" />
    </div>
  );
}
