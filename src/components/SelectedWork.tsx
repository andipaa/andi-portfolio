"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PAGE_SIZE, projects as fallbackProjects, type Project } from "@/data/projects";
import Reveal from "@/components/Reveal";

export default function SelectedWork({
  projects,
  workHeading = "Katalog karya.",
  projectLabel = "Proyek",
}: {
  projects?: Project[];
  workHeading?: string;
  projectLabel?: string;
}) {
  const list = projects ?? fallbackProjects; // kosong dari DB dihormati
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const touchX = useRef<number | null>(null);

  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visible = useMemo(
    () => list.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [safePage, list],
  );
  const project = selected === null ? null : list[selected];
  const gallery =
    project?.images && project.images.length > 0
      ? project.images
      : project?.thumbImageUrl
        ? [project.thumbImageUrl]
        : [];
  const slideIndex = gallery.length > 0 ? Math.min(slide, gallery.length - 1) : 0;
  const moveSlide = (step: number) => {
    if (gallery.length < 2) return;
    setSlide((current) => (current + step + gallery.length) % gallery.length);
  };

  const move = (step: number) => {
    if (selected === null) return;
    setSlide(0);
    setSelected((selected + step + list.length) % list.length);
  };

  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (selected === null) return;
    dialogRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      // Panah = slide gambar kalau galeri >1; Shift+panah selalu pindah proyek.
      // Kalau galeri 1 gambar, panah tetap pindah proyek seperti sebelumnya.
      if (event.key === "ArrowLeft") {
        if (event.shiftKey || gallery.length < 2) move(-1);
        else moveSlide(-1);
      }
      if (event.key === "ArrowRight") {
        if (event.shiftKey || gallery.length < 2) move(1);
        else moveSlide(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, gallery.length]);

  return (
    <section id="work" className="border-t-2 border-[var(--line)] bg-[var(--surface)] px-5 py-12 sm:px-8 lg:px-14">
      <div className="mx-auto max-w-6xl">
        <Reveal>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[var(--kicker)]">
              01 — SELECTED WORK
            </p>
            <h2 className="mt-2 font-display text-6xl font-extrabold uppercase leading-[0.95] sm:text-7xl">
              {workHeading}
            </h2>
          </div>
          <p className="rounded-full bg-[var(--pill-bg)] px-4 py-2.5 font-mono text-xs font-bold text-[var(--pill-ink)]">
            halaman {safePage + 1} / {pageCount}
          </p>
        </div>
        </Reveal>

        <Reveal delay={120}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item, index) => {
            const absoluteIndex = safePage * PAGE_SIZE + index;
            return (
              <article
                key={item.id}
                className="relative overflow-hidden rounded-[18px] border-2 border-[var(--line)] bg-[var(--card)] text-left shadow-[5px_5px_0_var(--line)] transition hover:-translate-y-1.5 hover:shadow-[7px_9px_0_var(--line)]"
              >
                <button
                  type="button"
                  aria-label={`Lihat detail ${item.title}`}
                  onClick={() => { setSlide(0); setSelected(absoluteIndex); }}
                  className="absolute inset-0 z-[1] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-deep)]"
                />
                <span className={`relative flex h-[150px] items-end overflow-hidden p-4 font-mono text-xs font-bold text-white ${item.thumbClass}`}>
                  {(item.images?.[0] || item.thumbImageUrl) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.images?.[0] || item.thumbImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : null}
                  {item.images && item.images.length > 1 ? (
                    <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px]">🖼 {item.images.length}</span>
                  ) : null}
                  <span className="absolute left-3 top-3 rounded-full border-2 border-[#171a17] bg-white px-2.5 py-1.5 text-[10px] tracking-wide text-[#171a17]">
                    {item.topic}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-[#171a17] px-2.5 py-1.5 text-[10px] text-[#bef264]">
                    {item.badge}
                  </span>
                  {item.linkUrl ? (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="relative z-[2] rounded-full bg-black/45 px-2.5 py-1 underline decoration-2 underline-offset-2 transition hover:bg-black/70"
                    >
                      {item.thumbLabel} ↗
                    </a>
                  ) : (
                    <span className="relative">{item.thumbLabel}</span>
                  )}
                </span>
                <span className="block p-5">
                  <span className="block text-2xl font-extrabold tracking-tight">{item.title}</span>
                  <span className="mt-2 block text-sm font-semibold leading-relaxed text-[var(--muted)]">
                    {item.short}
                  </span>
                  <span className="mt-4 flex items-center justify-between font-mono text-[11px] font-bold">
                    <span>produk {String(absoluteIndex + 1).padStart(2, "0")}</span>
                    <span className="rounded-full border-[1.5px] border-[var(--line)] bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5">
                      Lihat detail →
                    </span>
                  </span>
                </span>
              </article>
            );
          })}
        </div>
        </Reveal>

        {list.length === 0 && (
          <p className="rounded-[18px] border-2 border-dashed border-[var(--line)] bg-[var(--card)] p-8 text-center font-bold text-[var(--muted)]">
            Belum ada karya yang ditampilkan.
          </p>
        )}

        <div className="mt-7 flex items-center justify-center gap-2.5 font-mono text-xs font-bold">
          <button
            type="button"
            aria-label="Halaman sebelumnya"
            disabled={safePage === 0}
            onClick={() => setPage(Math.max(0, safePage - 1))}
            className="h-[42px] w-[42px] rounded-full border-2 border-[var(--line)] bg-[var(--card)] shadow-[3px_3px_0_var(--line)] transition enabled:hover:bg-[var(--accent)] enabled:hover:text-[var(--accent-ink)] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            ←
          </button>
          <span className="rounded-full bg-[var(--pill-bg)] px-4 py-3 text-[var(--pill-ink)]">
            {safePage + 1} / {pageCount}
          </span>
          <button
            type="button"
            aria-label="Halaman berikutnya"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}
            className="h-[42px] w-[42px] rounded-full border-2 border-[var(--line)] bg-[var(--card)] shadow-[3px_3px_0_var(--line)] transition enabled:hover:bg-[var(--accent)] enabled:hover:text-[var(--accent-ink)] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            →
          </button>
        </div>

        {project && selected !== null && (
          <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-[#171a17]/70 p-3 backdrop-blur-sm sm:items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Detail proyek ${project.title}`}
            onClick={() => setSelected(null)}
          >
          <article
            ref={dialogRef}
            tabIndex={-1}
            aria-live="polite"
            onClick={(event) => event.stopPropagation()}
            className="pop-in max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-[18px] border-2 border-[var(--line)] bg-[var(--surface)] p-6 shadow-[8px_8px_0_var(--line)] sm:p-8"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--kicker)]">
                {projectLabel.trim() ? `${projectLabel.trim()} ` : ""}
                {selected + 1} / {list.length}
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => move(-1)} className="rounded-full border-2 border-[var(--line)] bg-[var(--card)] px-4 py-2.5 font-mono text-xs font-bold shadow-[3px_3px_0_var(--line)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]">
                  ← Previous
                </button>
                <button type="button" onClick={() => move(1)} className="rounded-full border-2 border-[var(--line)] bg-[var(--card)] px-4 py-2.5 font-mono text-xs font-bold shadow-[3px_3px_0_var(--line)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]">
                  Next →
                </button>
                <button type="button" onClick={() => setSelected(null)} className="rounded-full border-2 border-[var(--line)] bg-[var(--card)] px-4 py-2.5 font-mono text-xs font-bold shadow-[3px_3px_0_var(--line)] transition hover:bg-[#fecdd3] hover:text-[#171a17]">
                  Tutup ×
                </button>
              </div>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div
                className={`relative flex h-[280px] items-end overflow-hidden rounded-[18px] border-2 border-[var(--line)] p-5 font-mono font-bold text-white shadow-[6px_6px_0_var(--line)] ${project.thumbClass}`}
                onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
                onTouchEnd={(e) => {
                  if (touchX.current === null || gallery.length < 2) return;
                  const dx = e.changedTouches[0].clientX - touchX.current;
                  if (Math.abs(dx) > 40) moveSlide(dx < 0 ? 1 : -1);
                  touchX.current = null;
                }}
              >
                {gallery.length > 0 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={gallery[slideIndex]} src={gallery[slideIndex]} alt={`Gambar ${slideIndex + 1} dari ${gallery.length} — ${project.title}`} className="absolute inset-0 h-full w-full object-cover" />
                ) : null}
                {gallery.length > 1 ? (
                  <>
                    <button type="button" aria-label="Gambar sebelumnya" onClick={() => moveSlide(-1)} className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#171a17] bg-white text-lg text-[#171a17] shadow-[3px_3px_0_#171a17] transition hover:-translate-y-[55%]">‹</button>
                    <button type="button" aria-label="Gambar berikutnya" onClick={() => moveSlide(1)} className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#171a17] bg-white text-lg text-[#171a17] shadow-[3px_3px_0_#171a17] transition hover:-translate-y-[55%]">›</button>
                    <span className="absolute right-3 top-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[11px]">{slideIndex + 1} / {gallery.length}</span>
                    <span className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
                      {gallery.map((_, i) => (
                        <button key={i} type="button" aria-label={`Ke gambar ${i + 1}`} onClick={() => setSlide(i)} className={`h-2.5 rounded-full border border-[#171a17] transition-all ${i === slideIndex ? "w-6 bg-[#bef264]" : "w-2.5 bg-white/80"}`} />
                      ))}
                    </span>
                  </>
                ) : null}
                {project.linkUrl ? (
                  <a href={project.linkUrl} target="_blank" rel="noopener noreferrer" className="relative rounded-full bg-black/45 px-3 py-1.5 underline decoration-2 underline-offset-2 transition hover:bg-black/70">
                    {project.thumbLabel} ↗
                  </a>
                ) : (
                  <span className="relative">{project.thumbLabel}</span>
                )}
              </div>
              <div>
                <span className="inline-block rounded-full border-2 border-[#171a17] bg-white px-3 py-1.5 font-mono text-[10px] font-bold tracking-wide text-[#171a17]">
                  {project.topic}
                </span>
                <h3 className="mt-3 text-4xl font-extrabold tracking-tight">{project.title}</h3>
                <p className="mt-3 font-semibold leading-relaxed text-[var(--muted)]">{project.description}</p>
                <dl className="mt-5 grid gap-2.5 font-mono text-xs">
                  {project.facts.map(([label, value], factIndex) => (
                    <div key={`${label}-${factIndex}`} className="flex justify-between gap-4 border-t-[1.5px] border-dashed border-[var(--muted)]/40 pt-2.5">
                      <dt>{label}</dt>
                      <dd className="break-all text-right font-bold">
                        {/^https?:\/\//.test(value.trim()) ? (
                          <a href={value.trim()} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-2 transition hover:opacity-70">
                            {value.trim()} ↗
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Teknologi">
                  {project.tags.map((tag, tagIndex) => (
                    <li key={`${tag}-${tagIndex}`} className="rounded-full border-[1.5px] border-[var(--line)] bg-[var(--card)] px-3 py-1.5 font-mono text-[11px] font-bold">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
          </div>
        )}
      </div>
    </section>
  );
}
