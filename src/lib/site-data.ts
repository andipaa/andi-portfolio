import { cache } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_BADGE_TEXTS, fallbackContent, SOCIAL_PLATFORMS, type SiteContent } from "@/data/content";
import { effectiveTheme, parseThemeSetting, scheduledTheme } from "@/lib/theme";
import { projects as fallbackProjects, type Project } from "@/data/projects";

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

// Hanya http(s) dan path lokal yang boleh jadi href/src dari database,
// supaya nilai seperti "javascript:..." tidak pernah dirender sebagai link.
function safeUrl(value: unknown): string {
  const url = str(value).trim();
  return /^https?:\/\//i.test(url) || url.startsWith("/") ? url : "";
}

function normalizeSocials(raw: unknown): SiteContent["socials"] {
  const list = Array.isArray(raw) ? raw : [];
  return SOCIAL_PLATFORMS.map((platform) => {
    const found = list.find(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null && (item as Record<string, unknown>).platform === platform,
    );
    const fallback = fallbackContent.socials.find((s) => s.platform === platform);
    return {
      platform,
      url: found ? safeUrl(found.url) : (fallback?.url ?? ""),
      active: typeof found?.active === "boolean" ? found.active : (fallback?.active ?? false),
    };
  });
}

function normalizeStickers(raw: unknown): SiteContent["stickers"] {
  if (!Array.isArray(raw)) return fallbackContent.stickers;
  // Array kosong dihormati: pemilik memang menghapus semua sticker.
  return raw
    .filter((s): s is Record<string, unknown> => typeof s === "object" && s !== null)
    .map((s) => ({
      label: str(s.label),
      color: str(s.color, "#bef264"),
      inRole: s.inRole === true,
    }))
    .filter((s) => s.label.trim());
}

function normalizeTerminal(raw: unknown): SiteContent["terminalLines"] {
  if (!Array.isArray(raw)) return fallbackContent.terminalLines;
  return raw
    .filter((l): l is Record<string, unknown> => typeof l === "object" && l !== null)
    .map((l) => ({ command: str(l.command), output: str(l.output) }));
}

function normalizeSkills(raw: unknown): SiteContent["skills"] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallbackContent.skills;
  const out: SiteContent["skills"] = {};
  for (const [topic, items] of Object.entries(raw as Record<string, unknown>)) {
    out[topic] = Array.isArray(items)
      ? items.filter((i): i is string => typeof i === "string")
      : [];
  }
  return out;
}

function normalizeBadgeTexts(raw: unknown): SiteContent["badgeTexts"] {
  const out = { ...DEFAULT_BADGE_TEXTS };
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const key of Object.keys(out) as (keyof typeof out)[]) {
      const value = (raw as Record<string, unknown>)[key];
      if (typeof value === "string") out[key] = value;
    }
  }
  return out;
}

function normalizeDockLabels(raw: unknown): SiteContent["dockLabels"] {
  const out = { ...fallbackContent.dockLabels };
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const key of Object.keys(out) as (keyof typeof out)[]) {
      const value = (raw as Record<string, unknown>)[key];
      if (typeof value === "string") out[key] = value;
    }
  }
  return out;
}

// Fallback tetap mengikuti jadwal tema, bukan selalu Default.
function fallbackSiteData(): { content: SiteContent; projects: Project[] } {
  return {
    content: { ...fallbackContent, theme: "auto", effectiveTheme: scheduledTheme() },
    projects: fallbackProjects,
  };
}

export const getSiteData = cache(async function getSiteData(): Promise<{ content: SiteContent; projects: Project[] }> {
  if (!supabase) return fallbackSiteData();
  try {
    const [contentRes, projectsRes] = await Promise.all([
      supabase.from("site_content").select("*").eq("id", 1).maybeSingle(),
      supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    ]);

    let content = fallbackSiteData().content;
    const row = contentRes.error ? null : contentRes.data;
    if (row) {
      const setting = parseThemeSetting(row.theme);
      content = {
        theme: setting,
        effectiveTheme: effectiveTheme(setting),
        badgeTexts: normalizeBadgeTexts(row.badge_texts),
        // String kosong dari panel dihormati (pemilik sengaja mengosongkan),
        // fallback hanya kalau kolomnya memang belum ada/bukan string.
        siteTitle: str(row.site_title, fallbackContent.siteTitle),
        panelTitle: str(row.panel_title, fallbackContent.panelTitle),
        heroKicker: str(row.hero_kicker, fallbackContent.heroKicker),
        heroSubcopy: str(row.hero_subcopy, fallbackContent.heroSubcopy),
        workHeading: str(row.work_heading, fallbackContent.workHeading),
        projectLabel: str(row.project_label, fallbackContent.projectLabel),
        stickers: normalizeStickers(row.stickers),
        aboutName: str(row.about_name, fallbackContent.aboutName),
        aboutText: str(row.about_text, fallbackContent.aboutText),
        profileImageUrl: safeUrl(row.profile_image_url),
        terminalLines: normalizeTerminal(row.terminal_lines),
        skills: normalizeSkills(row.skills),
        cvUrl: safeUrl(row.cv_url),
        contactText: str(row.contact_text, fallbackContent.contactText),
        contactEmail: str(row.contact_email, fallbackContent.contactEmail),
        socials: normalizeSocials(row.socials),
        footerText: str(row.footer_text, fallbackContent.footerText),
        dockLabels: normalizeDockLabels(row.dock_labels),
      };
    }

    let projects = fallbackProjects;
    if (!projectsRes.error && Array.isArray(projectsRes.data)) {
      // Daftar kosong dari DB dihormati; fallback hanya saat query gagal.
      projects = projectsRes.data.map((p: Record<string, unknown>) => {
        const images = Array.isArray(p.images)
          ? p.images.map((u) => safeUrl(u)).filter(Boolean)
          : [];
        const thumbImageUrl = safeUrl(p.thumb_image_url);
        return {
          id: String(p.id ?? ""),
          topic: str(p.topic),
          badge: str(p.badge),
          thumbLabel: str(p.thumb_label),
          thumbClass: str(p.thumb_class, fallbackProjects[0].thumbClass),
          thumbImageUrl,
          images: images.length > 0 ? images : thumbImageUrl ? [thumbImageUrl] : [],
          linkUrl: safeUrl(p.link_url),
          title: str(p.title),
          short: str(p.short),
          description: str(p.description),
          facts: Array.isArray(p.facts)
            ? p.facts
                .filter((f): f is unknown[] => Array.isArray(f))
                .map((f): [string, string] => [str(f[0]), str(f[1])])
            : [],
          tags: Array.isArray(p.tags)
            ? p.tags.filter((t): t is string => typeof t === "string")
            : [],
        };
      });
    }

    return { content, projects };
  } catch {
    return fallbackSiteData();
  }
});
