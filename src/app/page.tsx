import FloatingDock from "@/components/FloatingDock";
import Reveal from "@/components/Reveal";
import DraggableStickers from "@/components/DraggableStickers";
import DraggableBadge from "@/components/DraggableBadge";
import RoleRotator from "@/components/RoleRotator";
import SelectedWork from "@/components/SelectedWork";
import { getSiteData } from "@/lib/site-data";
import { connection } from "next/server";
import type { SocialItem } from "@/data/content";


const TITLE_ICONS: Record<string, string> = {
  natal: "🎄 ",
  ramadan: "☾ ",
  lebaran: "🌙 ",
  valentine: "💗 ",
  agustus: "🇮🇩 ",
  adha: "🌙 ",
  halloween: "🎃 ",
  spring: "🌸 ",
  summer: "☀️ ",
  autumn: "🍂 ",
  winter: "❄️ ",
  f1: "🏁 ",
};

// Data Supabase dibaca segar tiap kunjungan (blocking route, disengaja).
export const instant = false;

export async function generateMetadata() {
  await connection();
  const { content } = await getSiteData();
  return { title: `${TITLE_ICONS[content.effectiveTheme] ?? ""}${content.siteTitle}` };
}

const SNOW = [
  { left: "4%", size: 14, duration: 11, delay: 0 },
  { left: "12%", size: 10, duration: 14, delay: 2 },
  { left: "22%", size: 16, duration: 12, delay: 5 },
  { left: "34%", size: 9, duration: 15, delay: 1 },
  { left: "46%", size: 13, duration: 10, delay: 4 },
  { left: "58%", size: 10, duration: 13, delay: 7 },
  { left: "67%", size: 15, duration: 12, delay: 3 },
  { left: "76%", size: 9, duration: 16, delay: 6 },
  { left: "84%", size: 13, duration: 11, delay: 1.5 },
  { left: "92%", size: 11, duration: 14, delay: 8 },
  { left: "97%", size: 15, duration: 12, delay: 4.5 },
  { left: "52%", size: 8, duration: 17, delay: 9 },
];

const STARS = [
  { left: "8%", top: "14%", size: 13, delay: 0 },
  { left: "26%", top: "8%", size: 10, delay: 0.7 },
  { left: "58%", top: "12%", size: 12, delay: 1.3 },
  { left: "72%", top: "26%", size: 9, delay: 0.4 },
  { left: "90%", top: "58%", size: 12, delay: 1.8 },
  { left: "40%", top: "70%", size: 10, delay: 1 },
  { left: "14%", top: "62%", size: 9, delay: 2.1 },
];

const ORNAMENTS: Record<string, { glyphs: string[]; colors: string[]; big?: string; bigColor?: string }> = {
  valentine: { glyphs: ["♥", "♡"], colors: ["#f9a8d4", "#fda4af", "#fff1f2"] },
  agustus: { glyphs: ["▬", "◆"], colors: ["#ffffff", "#fecaca", "#fca5a5"] },
  adha: { glyphs: ["◆", "✦"], colors: ["#f59e0b", "#a3e635", "#fde68a"], big: "☾", bigColor: "#f59e0b" },
  halloween: { glyphs: ["🎃", "🦇"], colors: ["#fb923c", "#fdba74"], big: "🎃", bigColor: "#fb923c" },
  spring: { glyphs: ["🌸", "❀"], colors: ["#f9a8d4", "#f472b6", "#86efac"] },
  summer: { glyphs: ["☀", "✦"], colors: ["#f59e0b", "#facc15", "#38bdf8"], big: "☀", bigColor: "#f59e0b" },
  autumn: { glyphs: ["🍂", "🍁"], colors: ["#fb923c", "#fbbf24", "#ea580c"] },
  winter: { glyphs: ["❄", "✦"], colors: ["#ffffff", "#bae6fd", "#e0f2fe"] },
  f1: { glyphs: ["🏁", "▬"], colors: ["#e10600", "#ffffff", "#fca5a5"], big: "🏁", bigColor: "#e10600" },
};

function socialIcon(platform: string) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-5 w-5",
    "aria-hidden": true,
  };
  switch (platform) {
    case "instagram":
      return (
        <svg {...common}>
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
        </svg>
      );
    case "github":
      return (
        <svg {...common}>
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...common}>
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common}>
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-6 w-6">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-6 w-6">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
  }
}

const SOCIAL_BRAND: Record<string, string> = {
  instagram: "bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)] text-white",
  github: "bg-[#181717] text-white",
  linkedin: "bg-[#0a66c2] text-white",
  youtube: "bg-[#ff0000] text-white",
  tiktok: "bg-black text-white",
  whatsapp: "bg-[#25d366] text-white",
  telegram: "bg-[#26a5e4] text-white",
};

const SOCIAL_LABEL: Record<string, string> = {
  instagram: "Instagram",
  github: "GitHub",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
};

export default async function Home() {
  await connection();
  const { content, projects } = await getSiteData();
  const roles = content.stickers.filter((s) => s.inRole).map((s) => s.label);
  const activeSocials: SocialItem[] = content.socials.filter((s) => s.active && s.url);
  const footerParts = content.footerText.split("|").map((part) => part.trim());
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(content.contactEmail)}&su=${encodeURIComponent("Halo Andi — dari portfolio kamu")}&body=${encodeURIComponent("Halo Andi, saya [nama]. Saya mau ngobrol soal [keperluan]…")}`;
  const skillOrder = ["web-development", "database", "ai-terapan", "deep-learning"];
  const skillEntries = Object.entries(content.skills).sort(
    ([a], [b]) => (skillOrder.indexOf(a) + 99) % 99 - ((skillOrder.indexOf(b) + 99) % 99),
  );

  return (
    <main data-theme={content.effectiveTheme} className="overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <section className="hero-bg hero-dots relative flex min-h-svh flex-col overflow-hidden px-5 pb-28 pt-6 sm:px-8 lg:px-14">
        {content.effectiveTheme === "natal" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
            {SNOW.map((flake, i) => (
              <span
                key={i}
                className="snowflake"
                style={{
                  left: flake.left,
                  fontSize: flake.size,
                  animationDuration: `${flake.duration}s`,
                  animationDelay: `${flake.delay}s`,
                }}
              >
                ❄
              </span>
            ))}
          </div>
        )}
        {content.effectiveTheme === "ramadan" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
            <span className="absolute right-[6%] top-24 text-7xl text-[#fbbf24]">☾</span>
            {STARS.map((star, i) => (
              <span
                key={i}
                className="star"
                style={{ left: star.left, top: star.top, fontSize: star.size, animationDelay: `${star.delay}s` }}
              >
                ✦
              </span>
            ))}
          </div>
        )}

        {content.effectiveTheme === "lebaran" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
            <span className="absolute right-[6%] top-24 text-7xl text-[#fbbf24]">☾</span>
            {SNOW.map((flake, i) => (
              <span
                key={i}
                className="ketupat"
                style={{
                  left: flake.left,
                  fontSize: flake.size,
                  animationDuration: `${flake.duration + 4}s`,
                  animationDelay: `${flake.delay}s`,
                  color: i % 2 === 0 ? "#fbbf24" : "#4ade80",
                }}
              >
                ◆
              </span>
            ))}
            {STARS.map((star, i) => (
              <span
                key={i}
                className="star"
                style={{ left: star.left, top: star.top, fontSize: star.size, animationDelay: `${star.delay}s` }}
              >
                ✦
              </span>
            ))}
          </div>
        )}

        {ORNAMENTS[content.effectiveTheme] && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
            {ORNAMENTS[content.effectiveTheme].big && (
              <span
                className="absolute right-[6%] top-24 text-7xl"
                style={{ color: ORNAMENTS[content.effectiveTheme].bigColor }}
              >
                {ORNAMENTS[content.effectiveTheme].big}
              </span>
            )}
            {SNOW.map((flake, i) => {
              const ornament = ORNAMENTS[content.effectiveTheme];
              return (
                <span
                  key={i}
                  className="falling"
                  style={{
                    left: flake.left,
                    fontSize: flake.size + 4,
                    animationDuration: `${flake.duration + 3}s`,
                    animationDelay: `${flake.delay}s`,
                    color: ornament.colors[i % ornament.colors.length],
                  }}
                >
                  {ornament.glyphs[i % ornament.glyphs.length]}
                </span>
              );
            })}
          </div>
        )}

        <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between font-mono text-[11px] tracking-wide">
          <a
            href="#top"
            className="-rotate-2 rounded-lg bg-[var(--logo-bg)] px-3 py-2 font-bold text-[var(--logo-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-deep)]"
          >
            ANDI_
          </a>
        </div>

        <DraggableBadge text={content.badgeTexts[content.effectiveTheme]} />
        <DraggableStickers stickers={content.stickers} />

        <div id="top" className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-10">
          <p className="rise rise-1 font-mono text-xs font-bold tracking-[0.18em] text-[var(--kicker)]">
            {content.heroKicker}
          </p>
          <h1 className="rise rise-2 mt-2 font-display text-[clamp(4.75rem,11vw,8.75rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.015em]">
            Hey, I&apos;m
            <span className="name-outline block">Andi_</span>
          </h1>

          <RoleRotator roles={roles} />

          <p className="rise rise-4 relative z-10 mt-6 max-w-xl text-base font-semibold leading-relaxed text-[var(--muted)] sm:text-lg">
            {content.heroSubcopy}
          </p>
        </div>
      </section>

      <SelectedWork
        projects={projects}
        workHeading={content.workHeading}
        projectLabel={content.projectLabel}
      />

      <section id="about" className="border-t-2 border-[var(--line)] bg-[var(--dark)] px-5 py-14 text-[var(--dark-ink)] sm:px-8 lg:px-14">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[var(--accent)]">
            02 — ABOUT ME
          </p>
          <h2 className="mt-2 font-display text-6xl font-extrabold uppercase leading-[0.95] sm:text-7xl">
            Halo, saya <span className="text-[var(--accent)]">Andi.</span>
          </h2>

          <Reveal delay={120}>
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <article className="-rotate-1 rounded-[20px] border-2 border-black bg-[var(--profile-card)] p-6 text-[var(--profile-ink)] shadow-[7px_7px_0_var(--accent)]">
                {content.profileImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={content.profileImageUrl}
                    alt={`Foto ${content.aboutName}`}
                    className="h-44 w-full rounded-[14px] object-cover"
                  />
                ) : (
                  <div className="flex h-44 items-end rounded-[14px] bg-[radial-gradient(300px_180px_at_80%_10%,rgba(190,242,100,0.8),transparent_60%),linear-gradient(145deg,#365314,#171a17)] p-4 font-display text-5xl font-extrabold text-white">
                    ANDI_
                  </div>
                )}
                <h3 className="mt-5 text-2xl font-extrabold tracking-tight">{content.aboutName}</h3>
                <p className="mt-2 font-semibold leading-relaxed text-[var(--profile-muted)]">
                  {content.aboutText}
                </p>
              </article>

              <div className="overflow-x-auto rounded-[20px] border-2 border-white/20 bg-[var(--terminal-bg)] p-6 font-mono text-[13px] leading-[1.9] text-[var(--dark-ink)] shadow-[7px_7px_0_var(--shadow-soft)]">
                {content.terminalLines.map((line, i) => (
                  <div key={i} className={i > 0 ? "mt-4" : ""}>
                    <p>
                      <span className="text-[var(--accent)]">$</span> {line.command}
                    </p>
                    <p className="whitespace-pre-wrap text-[var(--dark-ink)]/60">{line.output}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="skills" className="border-t-2 border-[var(--line)] bg-[var(--bg)] px-5 py-14 sm:px-8 lg:px-14">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[var(--kicker)]">
                03 — KEAHLIAN PER TOPIK
              </p>
              <h2 className="mt-2 font-display text-6xl font-extrabold uppercase leading-[0.95] sm:text-7xl">
                Keahlian
                <br />
                per topik.
              </h2>
            </div>
            {content.cvUrl && (
              <a
                href={content.cvUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-full border-2 border-[var(--line)] bg-[var(--pill-bg)] px-6 py-4 font-mono text-sm font-bold text-[var(--pill-ink)] shadow-[5px_5px_0_var(--shadow-soft)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-deep)]"
              >
                Download CV (PDF) ↓
              </a>
            )}
          </div>

          <Reveal delay={120}>
            <div className="mt-8 overflow-hidden rounded-[20px] border-2 border-[var(--line)] bg-[var(--surface)] shadow-[7px_7px_0_var(--line)]">
              <div className="flex h-[42px] items-center bg-[var(--pill-bg)] px-4 font-mono text-xs font-bold text-[var(--pill-ink)]">
                andi / package.json
              </div>
              <div className="overflow-x-auto p-6 font-mono text-[13px] leading-loose sm:text-sm">
                <p>{"{"}</p>
                {skillEntries.map(([topic, items], i) => (
                  <p key={topic} className="pl-6">
                    <span className="font-bold text-[var(--accent-deep)]">&quot;{topic}&quot;</span>: [
                    {items.map((item, j) => (
                      <span key={`${item}-${j}`}>
                        <span className="text-[var(--kicker)]">&quot;{item}&quot;</span>
                        {j < items.length - 1 ? ", " : ""}
                      </span>
                    ))}
                    ]{i < skillEntries.length - 1 ? "," : ""}
                  </p>
                ))}
                <p>{"}"}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="contact" className="border-t-2 border-[var(--line)] bg-[var(--contact-bg)] px-5 pb-36 pt-14 text-[var(--contact-ink)] sm:px-8 lg:px-14">
        <Reveal>
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[var(--contact-muted)]">
              04 — CONTACT ME
            </p>
            <h2 className="mt-2 font-display text-[clamp(4.5rem,11vw,8rem)] font-extrabold uppercase leading-[0.92]">
              Punya ide?
              <br />
              Mari dibangun.
            </h2>
            <p className="mt-5 max-w-xl text-lg font-bold leading-relaxed text-[var(--contact-muted)]">
              {content.contactText}
            </p>
            <a
              href={gmailHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex rounded-full bg-[var(--pill-bg)] px-6 py-4 font-mono font-bold text-[var(--pill-ink)] shadow-[5px_5px_0_var(--shadow-soft)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_var(--shadow-soft)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--line)]"
            >
              Mulai ngobrol →
            </a>

            {activeSocials.length > 0 && (
              <nav aria-label="Media sosial" className="mt-6 flex flex-wrap gap-2.5">
                {activeSocials.map((social) => (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={SOCIAL_LABEL[social.platform] ?? social.platform}
                    title={SOCIAL_LABEL[social.platform] ?? social.platform}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--line)] shadow-[3px_3px_0_var(--line)] transition duration-200 hover:-translate-y-1 hover:-rotate-6 hover:shadow-[5px_6px_0_var(--shadow-soft)] active:translate-y-0 active:scale-95 active:shadow-[2px_2px_0_var(--line)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--line)] ${SOCIAL_BRAND[social.platform] ?? "bg-[#171a17] text-white"}`}
                  >
                    {socialIcon(social.platform)}
                  </a>
                ))}
              </nav>
            )}
          </div>
        </Reveal>
      </section>

      <footer className="flex flex-wrap justify-between gap-4 bg-[var(--dark)] px-5 pb-32 pt-7 font-mono text-xs text-[var(--dark-ink)]/70 sm:px-8 lg:px-14">
        <span>
          <strong className="text-[var(--accent)]">{footerParts[0] ?? ""}</strong>
        </span>
        <span>{footerParts[1] ?? ""}</span>
        <span>{footerParts[2] ?? ""}</span>
      </footer>

      <FloatingDock labels={content.dockLabels} />
    </main>
  );
}
