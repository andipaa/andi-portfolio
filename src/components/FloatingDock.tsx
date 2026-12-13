"use client";

import { useEffect, useState } from "react";
import { fallbackContent, type DockLabels } from "@/data/content";

export default function FloatingDock({ labels }: { labels?: DockLabels }) {
  const dock = labels ?? fallbackContent.dockLabels;
  const leftItems = [
    { id: "work", label: dock.work },
    { id: "about", label: dock.about },
  ];
  const rightItems = [
    { id: "skills", label: dock.skills },
    { id: "contact", label: dock.contact },
  ];
  const allItems = [...leftItems, ...rightItems];
  const [active, setActive] = useState("home");

  useEffect(() => {
    const sections = ["work", "about", "skills", "contact"]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );

    sections.forEach((section) => observer.observe(section));

    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.45) setActive("home");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const renderItem = (item: { id: string; label: string }) => (
    <a
      key={item.id}
      href={`#${item.id}`}
      aria-current={active === item.id ? "true" : undefined}
      className={`whitespace-nowrap rounded-full px-3.5 py-2.5 font-mono text-[11px] font-bold transition duration-200 hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-4 ${
        active === item.id
          ? "bg-[var(--accent)] text-[var(--accent-ink)]"
          : "text-[var(--dock-ink)] hover:bg-white/10"
      }`}
    >
      {item.label}
    </a>
  );

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/20 bg-[var(--dock-bg)] p-2 shadow-[0_20px_44px_var(--shadow-soft)] backdrop-blur-md"
    >
      {leftItems.map(renderItem)}

      <span
        aria-hidden="true"
        className="absolute -top-8 left-1/2 h-10 w-[3.75rem] -translate-x-1/2 rounded-t-full bg-[var(--dock-bg)]"
      />

      <a
        href="#top"
        onClick={(event) => {
          event.preventDefault();
          const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          window.scrollTo({
            top: 0,
            behavior: reduceMotion ? "auto" : "smooth",
          });
          window.history.replaceState(null, "", "#top");
        }}
        aria-label="Kembali ke home"
        title="Home"
        aria-current={active === "home" ? "true" : undefined}
        className={`absolute -top-7 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full transition duration-200 hover:-translate-x-1/2 hover:-translate-y-1 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          active === "home"
            ? "bg-[var(--accent)] text-[var(--accent-ink)]"
            : "bg-white text-[#171a17] hover:bg-[var(--accent)]"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
          <path d="M9 22v-8h6v8" />
        </svg>
      </a>

      {rightItems.map(renderItem)}
    </nav>
  );
}
