"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_BADGE_TEXTS,
  fallbackContent,
  SOCIAL_PLATFORMS,
  type SiteContent,
  type ThemeName,
  type ThemeSetting,
} from "@/data/content";
import {
  effectiveTheme,
  formatJakartaDate,
  nextScheduledChange,
  parseThemeSetting,
  scheduledTheme,
  THEME_LABELS,
} from "@/lib/theme";

type ProjectRow = {
  id: string;
  topic: string;
  badge: string;
  thumb_label: string;
  thumb_class: string;
  thumb_image_url?: string;
  images?: string[];
  link_url?: string;
  title: string;
  short: string;
  description: string;
  facts: [string, string][];
  tags: string[];
  sort_order: number;
};

const THUMB_PRESETS = [
  { label: "Lime hutan", value: "bg-[linear-gradient(135deg,#d9f99d,#365314)]" },
  { label: "Teal", value: "bg-[linear-gradient(135deg,#99f6e4,#0f766e)]" },
  { label: "Kuning oranye", value: "bg-[linear-gradient(135deg,#fde68a,#ea580c)]" },
  { label: "Pink ungu", value: "bg-[linear-gradient(135deg,#fecdd3,#7c3aed)]" },
  { label: "Biru cobalt", value: "bg-[linear-gradient(135deg,#bfdbfe,#1d4ed8)]" },
  { label: "Merah", value: "bg-[linear-gradient(135deg,#fecaca,#dc2626)]" },
  { label: "Emas zamrud", value: "bg-[linear-gradient(135deg,#fde68a,#047857)]" },
  { label: "Hitam lime", value: "bg-[linear-gradient(135deg,#3f6212,#171a17)]" },
];

const STICKER_COLORS = [
  { label: "Kuning", value: "#fde68a" },
  { label: "Teal", value: "#99f6e4" },
  { label: "Pink", value: "#fecdd3" },
  { label: "Lime", value: "#bef264" },
  { label: "Biru muda", value: "#bfdbfe" },
  { label: "Oranye", value: "#fed7aa" },
  { label: "Ungu muda", value: "#ddd6fe" },
  { label: "Putih", value: "#ffffff" },
];

const TABS = ["Sticker", "Karya", "About", "CV & Skills", "Kontak", "Footer & Dock", "Tema", "Akun"] as const;
type Tab = (typeof TABS)[number];

const inputCls =
  "w-full rounded-xl border-2 border-[var(--line)] bg-[var(--card)] px-3.5 py-2.5 font-semibold text-[var(--ink)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-deep)]";
const labelCls = "mb-1.5 block font-mono text-[11px] font-bold tracking-wide text-[var(--muted)]";
const btnCls =
  "rounded-full border-2 border-[var(--line)] bg-[var(--accent)] px-5 py-2.5 font-mono text-sm font-bold text-[var(--accent-ink)] shadow-[3px_3px_0_var(--line)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50";
const ghostBtnCls =
  "rounded-full border-2 border-[var(--line)] bg-[var(--card)] px-4 py-2 font-mono text-xs font-bold text-[var(--ink)] shadow-[3px_3px_0_var(--line)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40";
const cardCls =
  "rounded-[20px] border-2 border-[var(--line)] bg-[var(--surface)] p-5 shadow-[6px_6px_0_var(--line)] sm:p-6";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}


// ---------- Editor pangkas gambar (canvas bawaan, tanpa library) ----------
function needsCrop(file: File) {
  return file.type.startsWith("image/") && file.type !== "image/gif" && file.type !== "image/svg+xml";
}

function ImageCropper({
  file,
  aspect,
  aspectLabel,
  outW,
  outH,
  title,
  positionLabel,
  onApply,
  onCancel,
}: {
  file: File;
  aspect: number; // lebar / tinggi, terkunci sesuai display
  aspectLabel: string;
  outW: number;
  outH: number;
  title: string;
  positionLabel?: string;
  onApply: (cropped: File) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [applying, setApplying] = useState(false);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [stageW, setStageW] = useState(0);
  // Bingkai crop dalam koordinat piksel gambar asli; tinggi selalu w / aspect.
  const [crop, setCrop] = useState<{ x: number; y: number; w: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    mode: string;
    px: number;
    py: number;
    start: { x: number; y: number; w: number };
  } | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  useEffect(() => {
    const measure = () => setStageW(stageRef.current?.clientWidth ?? 0);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const maxCropW = natural ? Math.min(natural.w, natural.h * aspect) : 0;

  // Bingkai awal: sebesar mungkin, di tengah gambar.
  useEffect(() => {
    if (!natural) return;
    const w = Math.min(natural.w, natural.h * aspect);
    setCrop({ x: (natural.w - w) / 2, y: (natural.h - w / aspect) / 2, w });
  }, [natural, aspect]);

  // Gambar diam, dimuat utuh (contain) di panggung.
  const scale = natural && stageW ? Math.min(stageW / natural.w, 420 / natural.h) : 0;
  const dispW = natural ? natural.w * scale : 0;
  const dispH = natural ? natural.h * scale : 0;
  const imgX = (stageW - dispW) / 2;

  const clampCrop = useCallback(
    (c: { x: number; y: number; w: number }) => {
      if (!natural) return c;
      const minW = Math.min(maxCropW, Math.max(80, natural.w * 0.12));
      const w = Math.min(maxCropW, Math.max(minW, c.w));
      return {
        w,
        x: Math.min(natural.w - w, Math.max(0, c.x)),
        y: Math.min(natural.h - w / aspect, Math.max(0, c.y)),
      };
    },
    [natural, aspect, maxCropW],
  );

  const onDragMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !natural || !scale) return;
    const dx = (e.clientX - drag.px) / scale; // ke piksel gambar asli
    const dy = (e.clientY - drag.py) / scale;
    const s = drag.start;
    const sh = s.w / aspect;
    let next = { ...s };
    if (drag.mode === "move") {
      next = { x: s.x + dx, y: s.y + dy, w: s.w };
    } else if (drag.mode.length === 2) {
      // Sudut: sudut seberang jadi jangkar, rasio terkunci.
      const anchorX = drag.mode.includes("w") ? s.x + s.w : s.x;
      const anchorY = drag.mode.includes("n") ? s.y + sh : s.y;
      const rawW = drag.mode.includes("w") ? s.w - dx : s.w + dx;
      const rawH = drag.mode.includes("n") ? sh - dy : sh + dy;
      const w = Math.max(rawW, rawH * aspect);
      next = {
        w,
        x: drag.mode.includes("w") ? anchorX - w : anchorX,
        y: drag.mode.includes("n") ? anchorY - w / aspect : anchorY,
      };
    } else if (drag.mode === "e" || drag.mode === "w") {
      // Sisi kiri/kanan: lebar berubah, tinggi mengikuti, tengah vertikal tetap.
      const w = drag.mode === "e" ? s.w + dx : s.w - dx;
      next = {
        w,
        x: drag.mode === "w" ? s.x + s.w - w : s.x,
        y: s.y + sh / 2 - w / aspect / 2,
      };
    } else {
      // Sisi atas/bawah: tinggi berubah, lebar mengikuti, tengah horizontal tetap.
      const h = drag.mode === "s" ? sh + dy : sh - dy;
      const w = h * aspect;
      next = {
        w,
        x: s.x + s.w / 2 - w / 2,
        y: drag.mode === "n" ? s.y + sh - h : s.y,
      };
    }
    setCrop(clampCrop(next));
  };

  const startDrag = (mode: string) => (e: React.PointerEvent) => {
    if (!crop) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { mode, px: e.clientX, py: e.clientY, start: { ...crop } };
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img || !natural || !crop || applying) return;
    setApplying(true);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, crop.x, crop.y, crop.w, crop.w / aspect, 0, 0, outW, outH);
    const isPng = file.type === "image/png";
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setApplying(false);
          return;
        }
        const name = file.name.replace(/\.[^.]+$/, "") + (isPng ? "-crop.png" : "-crop.jpg");
        onApply(new File([blob], name, { type: isPng ? "image/png" : "image/jpeg" }));
      },
      isPng ? "image/png" : "image/jpeg",
      0.92,
    );
  };

  const cornerCls =
    "absolute z-10 h-7 w-7 touch-none border-white drop-shadow-[0_0_3px_rgba(0,0,0,0.9)]";
  const edgeCls =
    "absolute z-10 touch-none rounded-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.9)]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xl rounded-[20px] border-2 border-[var(--line)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-[6px_6px_0_var(--line)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-3xl font-extrabold uppercase">{title}</h2>
          {positionLabel && <span className="font-mono text-xs font-bold text-[var(--muted)]">{positionLabel}</span>}
        </div>
        <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
          Seret sudut atau sisi bingkai untuk mengatur besar area pangkas, seret tengahnya untuk
          memindah. Rasio terkunci {aspectLabel}, sama seperti ukuran tampilannya di web.
        </p>
        {loadError && (
          <p role="alert" className="mt-3 rounded-xl border-2 border-[var(--line)] bg-[#fecdd3] px-3 py-2 font-bold text-[#7f1d1d]">
            Gambar tidak bisa dibaca. Coba file lain, atau Batal untuk melewatinya.
          </p>
        )}
        <div
          ref={stageRef}
          className="relative mx-auto mt-4 w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-[var(--line)] bg-black/80"
          style={{ height: dispH || 240 }}
          onPointerMove={onDragMove}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        >
          {url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={url}
              alt="Gambar yang dipangkas"
              draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              onError={() => setLoadError(true)}
              className="absolute max-w-none"
              style={{ width: dispW || "100%", height: dispH || "auto", left: imgX, top: 0 }}
            />
          )}
          {crop && natural && scale > 0 && (
            <div
              role="slider"
              aria-label="Area pangkas, seret untuk memindah"
              className="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.65)]"
              style={{
                left: imgX + crop.x * scale,
                top: crop.y * scale,
                width: crop.w * scale,
                height: (crop.w / aspect) * scale,
              }}
              onPointerDown={startDrag("move")}
            >
              {/* Garis bantu sepertiga */}
              <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/40" />
              <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/40" />
              <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/40" />
              <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/40" />
              {/* Handle sudut */}
              <div aria-hidden className={`${cornerCls} -left-1 -top-1 cursor-nwse-resize border-l-4 border-t-4 rounded-tl-md`} onPointerDown={startDrag("nw")} />
              <div aria-hidden className={`${cornerCls} -right-1 -top-1 cursor-nesw-resize border-r-4 border-t-4 rounded-tr-md`} onPointerDown={startDrag("ne")} />
              <div aria-hidden className={`${cornerCls} -bottom-1 -left-1 cursor-nesw-resize border-b-4 border-l-4 rounded-bl-md`} onPointerDown={startDrag("sw")} />
              <div aria-hidden className={`${cornerCls} -bottom-1 -right-1 cursor-nwse-resize border-b-4 border-r-4 rounded-br-md`} onPointerDown={startDrag("se")} />
              {/* Handle sisi */}
              <div aria-hidden className={`${edgeCls} -top-1.5 left-1/2 h-3 w-10 -translate-x-1/2 cursor-ns-resize`} onPointerDown={startDrag("n")} />
              <div aria-hidden className={`${edgeCls} -bottom-1.5 left-1/2 h-3 w-10 -translate-x-1/2 cursor-ns-resize`} onPointerDown={startDrag("s")} />
              <div aria-hidden className={`${edgeCls} -left-1.5 top-1/2 h-10 w-3 -translate-y-1/2 cursor-ew-resize`} onPointerDown={startDrag("w")} />
              <div aria-hidden className={`${edgeCls} -right-1.5 top-1/2 h-10 w-3 -translate-y-1/2 cursor-ew-resize`} onPointerDown={startDrag("e")} />
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className={ghostBtnCls}
            disabled={!natural}
            onClick={() => {
              if (!natural) return;
              const w = maxCropW;
              setCrop({ x: (natural.w - w) / 2, y: (natural.h - w / aspect) / 2, w });
            }}
          >
            Bingkai penuh
          </button>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={ghostBtnCls} onClick={onCancel}>
              Batal
            </button>
            <button type="button" className={btnCls} disabled={!natural || !crop || applying || loadError} onClick={handleApply}>
              Terapkan &amp; upload
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [setting, setSetting] = useState<ThemeSetting>("default");
  const [previewTheme, setPreviewTheme] = useState<ThemeName | null>(null);
  // Tanggal dibaca di effect, bukan saat render: Cache Components menolak
  // new Date() di Client Component saat prerender (build produksi gagal).
  const [clock, setClock] = useState<{
    scheduled: ThemeName;
    nextTheme: ThemeName;
    nextDate: Date;
  } | null>(null);
  useEffect(() => {
    const next = nextScheduledChange();
    setClock({ scheduled: scheduledTheme(), nextTheme: next.theme, nextDate: next.date });
  }, [setting]);
  const activeTheme: ThemeName =
    setting === "auto" ? (clock?.scheduled ?? "default") : setting;
  const theme: ThemeName = previewTheme ?? activeTheme;
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [tab, setTab] = useState<Tab>("Sticker");
  const [content, setContent] = useState<SiteContent>(fallbackContent);
  // Draft skills disimpan sebagai teks mentah per topik selama mengetik.
  // Parsing koma hanya saat simpan, supaya nilai input tidak di-join ulang
  // tiap ketik dan kursor tidak lompat.
  const [skillDrafts, setSkillDrafts] = useState<[string, string][]>(() =>
    Object.entries(fallbackContent.skills).map(([topic, items]): [string, string] => [topic, items.join(", ")]),
  );
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingImageDeletes, setPendingImageDeletes] = useState<string[]>([]);
  const [cropQueue, setCropQueue] = useState<{
    kind: "profile" | "project";
    files: File[];
    idx: number;
    results: (File | null)[];
  } | null>(null);

  // Form karya
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    topic: "",
    badge: "",
    thumb_label: "",
    thumb_class: THUMB_PRESETS[0].value,
    thumb_image_url: "",
    images: [] as string[],
    imageMode: false,
    link_url: "",
    title: "",
    short: "",
    description: "",
    factsText: "",
    tagsText: "",
  });

  const notify = (ok: boolean, text: string) => setMsg({ ok, text });

  useEffect(() => {
    const icon =
      theme === "natal" ? "🎄 " :
      theme === "ramadan" ? "☾ " :
      theme === "lebaran" || theme === "adha" ? "🌙 " :
      theme === "valentine" ? "💗 " :
      theme === "agustus" ? "🇮🇩 " :
      theme === "halloween" ? "🎃 " : theme === "f1" ? "🏁 " :
      theme === "spring" ? "🌸 " :
      theme === "summer" ? "☀️ " :
      theme === "autumn" ? "🍂 " :
      theme === "winter" ? "❄️ " : "";
    document.title = `${icon}${content.panelTitle}`;
  }, [theme, content.panelTitle]);

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    const [contentRes, projectsRes] = await Promise.all([
      supabase.from("site_content").select("*").eq("id", 1).maybeSingle(),
      supabase.from("projects").select("*").order("sort_order", { ascending: true }),
    ]);
    if (contentRes.error || projectsRes.error) {
      notify(false, `Gagal memuat data panel: ${contentRes.error?.message ?? projectsRes.error?.message}`);
    }
    const row = contentRes.data;
    if (row) {
      const loadedTheme = parseThemeSetting(row.theme);
      setSetting(loadedTheme);
      const socials = SOCIAL_PLATFORMS.map((platform) => {
        const found = Array.isArray(row.socials)
          ? row.socials.find((s: { platform?: string }) => s.platform === platform)
          : null;
        const fb = fallbackContent.socials.find((s) => s.platform === platform);
        return {
          platform,
          url: found?.url ?? fb?.url ?? "",
          active: found?.active ?? fb?.active ?? false,
        };
      });
      setContent({
        theme: loadedTheme,
        effectiveTheme: effectiveTheme(loadedTheme),
        badgeTexts: { ...DEFAULT_BADGE_TEXTS, ...(row.badge_texts ?? {}) },
        siteTitle: row.site_title ?? "Andi_ — Web Developer",
        panelTitle: row.panel_title ?? "Panel — Andi_",
        heroKicker: row.hero_kicker ?? "PORTFOLIO — WEB DEVELOPMENT",
        heroSubcopy: row.hero_subcopy ?? "",
        workHeading: row.work_heading ?? fallbackContent.workHeading,
        projectLabel: row.project_label ?? fallbackContent.projectLabel,
        stickers: Array.isArray(row.stickers) ? row.stickers : [],
        aboutName: row.about_name ?? "",
        aboutText: row.about_text ?? "",
        profileImageUrl: row.profile_image_url ?? "",
        terminalLines: Array.isArray(row.terminal_lines) ? row.terminal_lines : [],
        skills: row.skills ?? {},
        cvUrl: row.cv_url ?? "",
        contactText: row.contact_text ?? "Punya ide atau cuma mau ngobrol soal web dan teknologi? Kirim pesan aja, nanti kubalas.",
        contactEmail: row.contact_email ?? "",
        socials,
        footerText: row.footer_text ?? "",
        dockLabels: { ...fallbackContent.dockLabels, ...(row.dock_labels ?? {}) },
      });
      setSkillDrafts(
        Object.entries((row.skills ?? {}) as Record<string, string[]>).map(([topic, items]) => [
          topic,
          (Array.isArray(items) ? items : []).join(", "),
        ]),
      );
    }
    if (Array.isArray(projectsRes.data)) setProjects(projectsRes.data as ProjectRow[]);
  }, []);

  // Tema dibaca sebelum login supaya halaman login ikut kulit tema aktif.
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase
      .from("site_content")
      .select("theme")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }: { data: { theme?: string } | null }) => {
        if (data?.theme) setSetting(parseThemeSetting(data.theme));
      });
    supabase.auth.getSession().then(({ data }: { data: { session: { user: { email?: string } } | null } }) => {
      setSessionEmail(data.session?.user.email ?? null);
      setAuthReady(true);
      if (data.session) void loadAll();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event: string, session: { user: { email?: string } } | null) => {
      setSessionEmail(session?.user.email ?? null);
      // TOKEN_REFRESHED/USER_UPDATED tidak boleh memuat ulang data:
      // itu menimpa editan panel yang belum disimpan.
      if (session && event === "SIGNED_IN") void loadAll();
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAll]);

  const saveContent = async (patch: Record<string, unknown>, successText: string): Promise<boolean> => {
    if (!supabase) {
      notify(false, "Supabase belum terhubung (env kosong).");
      return false;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from("site_content")
      .update(patch)
      .eq("id", 1)
      .select("id");
    setBusy(false);
    if (error) {
      notify(false, `Gagal simpan: ${error.message}`);
      return false;
    }
    if (!data || data.length === 0) {
      notify(false, "Gagal simpan: baris site_content (id=1) tidak ditemukan di database.");
      return false;
    }
    notify(true, successText);
    return true;
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) return notify(false, "Supabase belum terhubung (env kosong).");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    setBusy(false);
    if (error) notify(false, `Login gagal: ${error.message}`);
    else notify(true, "Login berhasil. Selamat ngedit!");
  };

  const handleChangePassword = async () => {
    if (!supabase) return;
    if (newPassword.length < 6) return notify(false, "Password baru minimal 6 karakter.");
    if (newPassword !== confirmPassword) return notify(false, "Konfirmasi password tidak sama.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) notify(false, `Gagal ganti password: ${error.message}`);
    else {
      setNewPassword("");
      setConfirmPassword("");
      notify(true, "Password tersimpan di Supabase. Login berikutnya pakai password baru.");
    }
  };

  const handleChangeEmail = async () => {
    if (!supabase) return;
    const email = newEmail.trim();
    if (!email.includes("@")) return notify(false, "Email baru tidak valid.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ email });
    setBusy(false);
    if (error) notify(false, `Gagal ganti email: ${error.message}`);
    else {
      setNewEmail("");
      notify(true, "Link konfirmasi dikirim ke email baru. Klik link itu untuk mengaktifkan email login baru.");
    }
  };

  const handleLogout = async () => {
    await supabase?.auth.signOut();
    setSessionEmail(null);
    notify(true, "Sudah logout.");
  };

  const uploadFile = async (file: File, folder: string): Promise<string | null> => {
    if (!supabase) return null;
    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { upsert: true });
    if (error) {
      notify(false, `Upload gagal: ${error.message}`);
      return null;
    }
    return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
  };

  const removeFromStorage = async (url: string) => {
    if (!supabase || !url.includes("/media/")) return;
    const path = url.split("/media/")[1];
    if (path) await supabase.storage.from("media").remove([decodeURIComponent(path)]);
  };

  // ---------- Crop + upload gambar ----------
  const finishImageUploads = async (kind: "profile" | "project", files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    if (kind === "profile") {
      const url = await uploadFile(files[0], "profile");
      setBusy(false);
      if (url) {
        setContent((c) => ({ ...c, profileImageUrl: url }));
        await saveContent({ profile_image_url: url }, "Foto profil terpasang.");
      }
    } else {
      const urls: string[] = [];
      for (const file of files) {
        const url = await uploadFile(file, "projects");
        if (url) urls.push(url);
      }
      setBusy(false);
      if (urls.length > 0) {
        setDraft((d) => ({ ...d, images: [...d.images, ...urls] }));
        notify(true, `${urls.length} gambar terupload. Klik Simpan perubahan untuk memasangnya.`);
      }
    }
  };

  // GIF/SVG dilewati crop-nya (upload apa adanya); sisanya dipangkas satu per satu.
  const startImageUploads = (kind: "profile" | "project", files: File[]) => {
    if (files.length === 0) return;
    const results: (File | null)[] = files.map((file) => (needsCrop(file) ? null : file));
    const firstCrop = files.findIndex((file) => needsCrop(file));
    if (firstCrop === -1) {
      void finishImageUploads(kind, files);
      return;
    }
    setCropQueue({ kind, files, idx: firstCrop, results });
  };

  const advanceCropQueue = (result: File | null) => {
    if (!cropQueue) return;
    const results = [...cropQueue.results];
    results[cropQueue.idx] = result;
    let idx = cropQueue.idx + 1;
    while (idx < cropQueue.files.length && !needsCrop(cropQueue.files[idx])) idx++;
    if (idx >= cropQueue.files.length) {
      const kind = cropQueue.kind;
      setCropQueue(null);
      void finishImageUploads(kind, results.filter((file): file is File => file !== null));
    } else {
      setCropQueue({ ...cropQueue, idx, results });
    }
  };

  // ---------- Karya ----------
  const startEditProject = (project: ProjectRow) => {
    setEditingId(project.id);
    setDraft({
      topic: project.topic,
      badge: project.badge,
      thumb_label: project.thumb_label,
      thumb_class: project.thumb_class,
      thumb_image_url: project.thumb_image_url ?? "",
      images:
        Array.isArray(project.images) && project.images.filter(Boolean).length > 0
          ? project.images.filter(Boolean)
          : project.thumb_image_url
            ? [project.thumb_image_url]
            : [],
      imageMode: Boolean(
        (Array.isArray(project.images) && project.images.filter(Boolean).length > 0) ||
          project.thumb_image_url,
      ),
      link_url: project.link_url ?? "",
      title: project.title,
      short: project.short,
      description: project.description,
      factsText: (project.facts ?? []).map(([k, v]) => `${k}: ${v}`).join("\n"),
      tagsText: (project.tags ?? []).join(", "),
    });
  };

  const resetDraft = () => {
    setPendingImageDeletes([]);
    setEditingId(null);
    setDraft({
      topic: "",
      badge: "",
      thumb_label: "",
      thumb_class: THUMB_PRESETS[0].value,
      thumb_image_url: "",
      images: [],
      imageMode: false,
      link_url: "",
      title: "",
      short: "",
      description: "",
      factsText: "",
      tagsText: "",
    });
  };

  const saveProject = async () => {
    if (!supabase) return;
    if (!draft.title.trim()) return notify(false, "Judul karya wajib diisi.");
    const facts = draft.factsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const idx = line.indexOf(":");
        return idx === -1
          ? [line, ""]
          : [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
      });
    const tags = draft.tagsText.split(",").map((t) => t.trim()).filter(Boolean);
    const payload = {
      topic: draft.topic,
      badge: draft.badge,
      thumb_label: draft.thumb_label,
      thumb_class: draft.thumb_class,
      thumb_image_url: draft.imageMode ? (draft.images[0] ?? "") : "",
      images: draft.imageMode ? draft.images : [],
      link_url: draft.link_url.trim(),
      title: draft.title,
      short: draft.short,
      description: draft.description,
      facts,
      tags,
    };
    setBusy(true);
    const result = editingId
      ? await supabase.from("projects").update(payload).eq("id", editingId)
      : await supabase.from("projects").insert({
          ...payload,
          sort_order: (projects[projects.length - 1]?.sort_order ?? 0) + 1,
        });
    setBusy(false);
    if (result.error) return notify(false, `Gagal simpan karya: ${result.error.message}`);
    // File gambar yang dihapus dari draft baru dibuang dari storage sekarang,
    // setelah simpan berhasil — batal edit tidak merusak gambar yang masih dipakai.
    for (const url of pendingImageDeletes) {
      if (!payload.images.includes(url)) await removeFromStorage(url);
    }
    setPendingImageDeletes([]);
    notify(true, editingId ? "Karya diperbarui." : "Karya ditambahkan.");
    resetDraft();
    void loadAll();
  };

  const deleteProject = async (project: ProjectRow) => {
    if (!supabase) return;
    if (!window.confirm(`Hapus karya "${project.title}"?`)) return;
    const { error } = await supabase.from("projects").delete().eq("id", project.id);
    if (error) return notify(false, `Gagal hapus: ${error.message}`);
    notify(true, "Karya dihapus.");
    if (editingId === project.id) resetDraft();
    void loadAll();
  };

  const moveProject = async (index: number, step: number) => {
    if (!supabase) return;
    const other = index + step;
    if (other < 0 || other >= projects.length) return;
    const reordered = [...projects];
    [reordered[index], reordered[other]] = [reordered[other], reordered[index]];
    setBusy(true);
    for (let i = 0; i < reordered.length; i++) {
      if (reordered[i].sort_order === i + 1) continue;
      const { error } = await supabase
        .from("projects")
        .update({ sort_order: i + 1 })
        .eq("id", reordered[i].id);
      if (error) {
        setBusy(false);
        notify(false, `Gagal mengubah urutan: ${error.message}`);
        void loadAll();
        return;
      }
    }
    setBusy(false);
    void loadAll();
  };

  const changeTheme = async (next: ThemeSetting) => {
    const previous = setting;
    setSetting(next);
    setPreviewTheme(null);
    setContent((c) => ({ ...c, theme: next, effectiveTheme: effectiveTheme(next) }));
    const saved = await saveContent(
      { theme: next },
      next === "auto"
        ? `Mode otomatis aktif. Tema sekarang: ${THEME_LABELS[effectiveTheme(next)]}.`
        : `Tema ${THEME_LABELS[next]} aktif. Panel + situs publik ikut berubah.`,
    );
    if (!saved) {
      setSetting(previous);
      setContent((c) => ({ ...c, theme: previous, effectiveTheme: effectiveTheme(previous) }));
    }
  };

  const footerParts = content.footerText.split("|");
  const setFooterPart = (index: number, value: string) => {
    const parts = [footerParts[0] ?? "", footerParts[1] ?? "", footerParts[2] ?? ""];
    parts[index] = value;
    setContent((c) => ({ ...c, footerText: parts.join("|") }));
  };

  const handleEnterSave = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    const target = e.target as HTMLElement;
    if (target.tagName !== "INPUT") return;
    const input = target as HTMLInputElement;
    if (["checkbox", "file", "radio"].includes(input.type)) return;
    const scope = target.closest("[data-save-scope]") ?? target.closest("section");
    if (!scope) return;
    const buttons = Array.from(scope.querySelectorAll("button")).filter((b) =>
      /^(Simpan|Tambah karya)/.test(b.textContent?.trim() ?? ""),
    );
    const btn = buttons[buttons.length - 1];
    if (btn && !btn.disabled) {
      e.preventDefault();
      btn.click();
    }
  };

  return (
    <main data-theme={theme} onKeyDown={handleEnterSave} className="min-h-svh bg-[var(--bg)] px-4 py-8 text-[var(--ink)] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[var(--kicker)]">
              PANEL EDIT {theme !== "default" ? `· TEMA ${theme.toUpperCase()}` : ""}
            </p>
            <h1 className="font-display text-5xl font-extrabold uppercase leading-none">
              {theme === "natal" ? "🎄 " : theme === "ramadan" ? "☾ " : theme === "lebaran" || theme === "adha" ? "🌙 " : theme === "valentine" ? "💗 " : theme === "agustus" ? "🇮🇩 " : theme === "halloween" ? "🎃 " : theme === "spring" ? "🌸 " : theme === "summer" ? "☀️ " : theme === "autumn" ? "🍂 " : theme === "winter" ? "❄️ " : theme === "f1" ? "🏁 " : ""}Andi_
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" className={ghostBtnCls}>
              Lihat situs →
            </a>
            {sessionEmail && (
              <button type="button" onClick={handleLogout} className={ghostBtnCls}>
                Logout
              </button>
            )}
          </div>
        </header>

        {msg && (
          <p
            role="status"
            className={`mb-5 rounded-2xl border-2 border-[var(--line)] px-4 py-3 font-bold shadow-[4px_4px_0_var(--line)] ${
              msg.ok ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[#fecdd3] text-[#7f1d1d]"
            }`}
          >
            {msg.text}
          </p>
        )}

        {previewTheme && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--card)] px-4 py-3 font-bold text-[var(--ink)]">
            <span>
              Mode preview: tema {THEME_LABELS[previewTheme]} hanya tampil di panel ini, situs publik tidak berubah.
            </span>
            <button type="button" className={ghostBtnCls} onClick={() => setPreviewTheme(null)}>
              Keluar preview
            </button>
          </div>
        )}

        {!authReady ? (
          <p className="font-mono font-bold">Memuat…</p>
        ) : !sessionEmail ? (
          <form onSubmit={handleLogin} className={`${cardCls} mx-auto max-w-md`}>
            <h2 className="font-display text-4xl font-extrabold uppercase">Login admin</h2>
            <p className="mt-1 font-semibold text-[var(--muted)]">
              Khusus pemilik situs. Tidak ada pendaftaran akun baru di sini.
            </p>
            <div className="mt-5 grid gap-4">
              <Field label="EMAIL">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className={inputCls}
                  autoComplete="email"
                />
              </Field>
              <Field label="PASSWORD">
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className={inputCls}
                  autoComplete="current-password"
                />
              </Field>
              <button type="submit" disabled={busy} className={btnCls}>
                {busy ? "Masuk…" : "Masuk"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <nav aria-label="Tab panel" className="mb-5 flex flex-wrap gap-2">
              {TABS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setTab(name)}
                  aria-current={tab === name ? "true" : undefined}
                  className={`rounded-full border-2 border-[var(--line)] px-4 py-2 font-mono text-xs font-bold shadow-[3px_3px_0_var(--line)] transition hover:-translate-y-0.5 ${
                    tab === name
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--card)] text-[var(--ink)]"
                  }`}
                >
                  {name}
                </button>
              ))}
            </nav>

            {tab === "Sticker" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Sticker hero</h2>
                <p className="mt-1 font-semibold text-[var(--muted)]">
                  Sticker yang dicentang “masuk role pill” akan berganti-ganti di pill bawah nama.
                </p>
                <div data-save-scope>
                <div className="mt-5 grid gap-3">
                  {content.stickers.map((sticker, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <input
                        value={sticker.label}
                        aria-label="Label sticker"
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            stickers: c.stickers.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)),
                          }))
                        }
                        className={`${inputCls} min-w-36 flex-1`}
                      />
                      <select
                        value={sticker.color.startsWith("#") ? sticker.color : "#fde68a"}
                        aria-label="Warna sticker"
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            stickers: c.stickers.map((s, j) => (j === i ? { ...s, color: e.target.value } : s)),
                          }))
                        }
                        className="rounded-xl border-2 border-[var(--line)] bg-[var(--card)] px-3 py-2.5 font-semibold text-[var(--ink)]"
                      >
                        {STICKER_COLORS.map((color) => (
                          <option key={color.value} value={color.value}>
                            {color.label}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 font-mono text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={sticker.inRole}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              stickers: c.stickers.map((s, j) => (j === i ? { ...s, inRole: e.target.checked } : s)),
                            }))
                          }
                          className="h-5 w-5 accent-[#65a30d]"
                        />
                        masuk role pill
                      </label>
                      <button
                        type="button"
                        className={ghostBtnCls}
                        onClick={() =>
                          setContent((c) => ({ ...c, stickers: c.stickers.filter((_, j) => j !== i) }))
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ghostBtnCls}
                    onClick={() =>
                      setContent((c) => ({
                        ...c,
                        stickers: [...c.stickers, { label: "Baru", color: "#bef264", inRole: false }],
                      }))
                    }
                  >
                    + Tambah sticker
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className={btnCls}
                    onClick={() => saveContent({ stickers: content.stickers }, "Sticker tersimpan.")}
                  >
                    Simpan sticker
                  </button>
                </div>
                </div>
                <div data-save-scope className="mt-6 border-t-2 border-dashed border-[var(--muted)]/40 pt-5">
                  <Field label="KICKER HERO (TEKS KECIL DI ATAS NAMA)">
                    <input
                      value={content.heroKicker}
                      onChange={(e) => setContent((c) => ({ ...c, heroKicker: e.target.value }))}
                      className={inputCls}
                    />
                  </Field>
                  <div className="mt-4">
                  <Field label="TEKS HERO (DI BAWAH ROLE PILL)">
                    <textarea
                      rows={3}
                      value={content.heroSubcopy}
                      onChange={(e) => setContent((c) => ({ ...c, heroSubcopy: e.target.value }))}
                      className={inputCls}
                    />
                  </Field>
                  <button
                    type="button"
                    disabled={busy}
                    className={`${btnCls} mt-3`}
                    onClick={() => saveContent({ hero_kicker: content.heroKicker, hero_subcopy: content.heroSubcopy }, "Teks hero tersimpan.")}
                  >
                    Simpan teks hero
                  </button>
                  </div>
                </div>
              </section>
            )}

            {tab === "Karya" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Karya</h2>
                <div data-save-scope className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="JUDUL SECTION KARYA">
                    <input
                      value={content.workHeading}
                      onChange={(e) => setContent((c) => ({ ...c, workHeading: e.target.value }))}
                      className={inputCls}
                      placeholder="Katalog karya."
                    />
                  </Field>
                  <Field label="LABEL POPUP (DIIKUTI NOMOR / TOTAL)">
                    <input
                      value={content.projectLabel}
                      onChange={(e) => setContent((c) => ({ ...c, projectLabel: e.target.value }))}
                      className={inputCls}
                      placeholder="Proyek"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      disabled={busy}
                      className={btnCls}
                      onClick={() =>
                        saveContent(
                          {
                            work_heading: content.workHeading,
                            project_label: content.projectLabel,
                          },
                          "Label karya tersimpan.",
                        )
                      }
                    >
                      Simpan label karya
                    </button>
                  </div>
                </div>
                <div className="mt-6 grid gap-2">
                  {projects.map((project, i) => (
                    <div
                      key={project.id}
                      className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[var(--line)] bg-[var(--card)] px-4 py-3"
                    >
                      <span className="min-w-40 flex-1 font-extrabold">{project.title}</span>
                      <span className="font-mono text-[11px] font-bold text-[var(--muted)]">{project.topic}</span>
                      <button type="button" className={ghostBtnCls} disabled={busy || i === 0} onClick={() => moveProject(i, -1)} aria-label="Naik">
                        ↑
                      </button>
                      <button type="button" className={ghostBtnCls} disabled={busy || i === projects.length - 1} onClick={() => moveProject(i, 1)} aria-label="Turun">
                        ↓
                      </button>
                      <button type="button" className={ghostBtnCls} onClick={() => startEditProject(project)}>
                        Edit
                      </button>
                      <button type="button" className={ghostBtnCls} onClick={() => deleteProject(project)}>
                        Hapus
                      </button>
                    </div>
                  ))}
                  {projects.length === 0 && <p className="font-semibold text-[var(--muted)]">Belum ada karya.</p>}
                </div>

                <h3 className="mt-7 font-display text-3xl font-extrabold uppercase">
                  {editingId ? "Edit karya" : "Tambah karya"}
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="JUDUL *">
                    <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="LABEL TOPIK">
                    <input value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} className={inputCls} placeholder="WEB APP · AI TERAPAN" />
                  </Field>
                  <Field label="BADGE">
                    <input value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} className={inputCls} placeholder="LIVE ●" />
                  </Field>
                  <Field label="TEKS THUMBNAIL">
                    <input value={draft.thumb_label} onChange={(e) => setDraft({ ...draft, thumb_label: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="LINK TEKS THUMBNAIL (KOSONGKAN KALAU TIDAK ADA)">
                    <input value={draft.link_url} onChange={(e) => setDraft({ ...draft, link_url: e.target.value })} className={inputCls} placeholder="https://csaikebun.site.je" />
                  </Field>
                  <Field label="THUMBNAIL / GALERI GAMBAR">
                    <select
                      value={draft.imageMode ? "__image__" : draft.thumb_class}
                      onChange={(e) => {
                        if (e.target.value === "__image__") {
                          setDraft({ ...draft, imageMode: true });
                        } else {
                          setDraft({ ...draft, thumb_class: e.target.value, imageMode: false });
                        }
                      }}
                      className={inputCls}
                    >
                      {THUMB_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          Warna: {preset.label}
                        </option>
                      ))}
                      <option value="__image__">🖼 Gambar (upload, bisa banyak)</option>
                      {!THUMB_PRESETS.some((p) => p.value === draft.thumb_class) && !draft.imageMode && (
                        <option value={draft.thumb_class}>Warna saat ini</option>
                      )}
                    </select>
                    {draft.imageMode ? (
                      <span className="mt-3 block">
                        {draft.images.length > 0 ? (
                          <span className="mb-3 grid grid-cols-3 gap-2">
                            {draft.images.map((url, i) => (
                              <span key={`${url}-${i}`} className="relative block overflow-hidden rounded-xl border-2 border-[var(--line)]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={url} alt={`Gambar ${i + 1}`} className="h-20 w-full object-cover" />
                                <span className="absolute left-1 top-1 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                  {i === 0 ? "1 · thumbnail" : i + 1}
                                </span>
                                <span className="flex justify-between bg-[var(--card)] px-1 py-1">
                                  <button type="button" aria-label="Geser kiri" disabled={i === 0} className="px-1.5 font-bold disabled:opacity-30" onClick={() => { const images=[...draft.images]; [images[i-1],images[i]]=[images[i],images[i-1]]; setDraft({...draft,images}); }}>←</button>
                                  <button type="button" aria-label="Hapus gambar" className="px-1.5 font-bold" onClick={() => { setPendingImageDeletes((p) => [...p, url]); setDraft((d)=>({...d,images:d.images.filter((_,j)=>j!==i)})); }}>×</button>
                                  <button type="button" aria-label="Geser kanan" disabled={i === draft.images.length-1} className="px-1.5 font-bold disabled:opacity-30" onClick={() => { const images=[...draft.images]; [images[i+1],images[i]]=[images[i],images[i+1]]; setDraft({...draft,images}); }}>→</button>
                                </span>
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="mb-3 block text-sm font-semibold opacity-70">Belum ada gambar. Upload satu atau banyak sekaligus — gambar pertama jadi thumbnail card, sisanya slider di popup.</span>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="block w-full text-sm font-bold"
                          onChange={(e) => {
                            startImageUploads("project", Array.from(e.target.files ?? []));
                            e.target.value = "";
                          }}
                        />
                      </span>
                    ) : null}
                  </Field>
                  <Field label="TAG TEKNOLOGI (PISAH KOMA)">
                    <input value={draft.tagsText} onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })} className={inputCls} placeholder="Laravel, MySQL" />
                  </Field>
                </div>
                <div className="mt-4 grid gap-4">
                  <Field label="DESKRIPSI SINGKAT (DI CARD)">
                    <textarea rows={2} value={draft.short} onChange={(e) => setDraft({ ...draft, short: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="DESKRIPSI DETAIL (DI POPUP)">
                    <textarea rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="FAKTA (SATU BARIS SATU FAKTA, FORMAT: label: nilai)">
                    <textarea rows={3} value={draft.factsText} onChange={(e) => setDraft({ ...draft, factsText: e.target.value })} className={`${inputCls} font-mono text-sm`} placeholder={"role: AI chat\nstack: Laravel · MySQL"} />
                  </Field>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" disabled={busy} className={btnCls} onClick={saveProject}>
                    {editingId ? "Simpan perubahan" : "Tambah karya"}
                  </button>
                  {editingId && (
                    <button type="button" className={ghostBtnCls} onClick={resetDraft}>
                      Batal edit
                    </button>
                  )}
                </div>
              </section>
            )}

            {tab === "About" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">About Me</h2>
                <div className="mt-5 grid gap-4">
                  <Field label="FOTO PROFIL">
                    <div className="grid gap-3">
                      {content.profileImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={content.profileImageUrl} alt="Foto profil saat ini" className="aspect-[20/7] w-full max-w-md rounded-2xl border-2 border-[var(--line)] object-cover" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        aria-label="Upload foto profil"
                        className="font-semibold"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) startImageUploads("profile", [file]);
                          e.target.value = "";
                        }}
                      />
                      {content.profileImageUrl && (
                        <button
                          type="button"
                          className={ghostBtnCls}
                          onClick={async () => {
                            const oldUrl = content.profileImageUrl;
                            if (await saveContent({ profile_image_url: "" }, "Foto profil dihapus, kembali placeholder.")) {
                              setContent((c) => ({ ...c, profileImageUrl: "" }));
                              await removeFromStorage(oldUrl);
                            }
                          }}
                        >
                          Hapus foto
                        </button>
                      )}
                    </div>
                  </Field>
                  <Field label="NAMA DI KARTU PROFIL">
                    <input value={content.aboutName} onChange={(e) => setContent((c) => ({ ...c, aboutName: e.target.value }))} className={inputCls} />
                  </Field>
                  <Field label="TEKS KARTU PROFIL">
                    <textarea rows={3} value={content.aboutText} onChange={(e) => setContent((c) => ({ ...c, aboutText: e.target.value }))} className={inputCls} />
                  </Field>
                </div>

                <h3 className="mt-7 font-display text-3xl font-extrabold uppercase">Terminal</h3>
                <div className="mt-4 grid gap-3">
                  {content.terminalLines.map((line, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                      <input
                        value={line.command}
                        aria-label="Perintah terminal"
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            terminalLines: c.terminalLines.map((l, j) => (j === i ? { ...l, command: e.target.value } : l)),
                          }))
                        }
                        className={`${inputCls} font-mono text-sm`}
                      />
                      <input
                        value={line.output}
                        aria-label="Output terminal"
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            terminalLines: c.terminalLines.map((l, j) => (j === i ? { ...l, output: e.target.value } : l)),
                          }))
                        }
                        className={`${inputCls} font-mono text-sm`}
                      />
                      <button
                        type="button"
                        className={ghostBtnCls}
                        onClick={() =>
                          setContent((c) => ({ ...c, terminalLines: c.terminalLines.filter((_, j) => j !== i) }))
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ghostBtnCls}
                    onClick={() =>
                      setContent((c) => ({ ...c, terminalLines: [...c.terminalLines, { command: "", output: "" }] }))
                    }
                  >
                    + Tambah baris terminal
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className={btnCls}
                    onClick={() =>
                      saveContent(
                        {
                          about_name: content.aboutName,
                          about_text: content.aboutText,
                          terminal_lines: content.terminalLines,
                        },
                        "About tersimpan.",
                      )
                    }
                  >
                    Simpan about
                  </button>
                </div>
              </section>
            )}

            {tab === "CV & Skills" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">CV &amp; Skills</h2>
                <div className="mt-5">
                  <Field label="FILE CV (PDF)">
                    <div className="flex flex-wrap items-center gap-3">
                      {content.cvUrl ? (
                        <a href={content.cvUrl} target="_blank" rel="noopener noreferrer" className={ghostBtnCls}>
                          Lihat CV saat ini ↗
                        </a>
                      ) : (
                        <span className="font-semibold text-[var(--muted)]">
                          Belum ada CV — tombol Download CV disembunyikan di situs.
                        </span>
                      )}
                      <input
                        type="file"
                        accept="application/pdf"
                        aria-label="Upload CV PDF"
                        className="font-semibold"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          if (file.type !== "application/pdf") {
                            notify(false, "CV harus file PDF.");
                            return;
                          }
                          setBusy(true);
                          const url = await uploadFile(file, "cv");
                          setBusy(false);
                          if (url) {
                            setContent((c) => ({ ...c, cvUrl: url }));
                            await saveContent({ cv_url: url }, "CV terpasang. Tombol Download CV sekarang tampil.");
                          }
                        }}
                      />
                      {content.cvUrl && (
                        <button
                          type="button"
                          className={ghostBtnCls}
                          onClick={async () => {
                            const oldUrl = content.cvUrl;
                            if (await saveContent({ cv_url: "" }, "CV dihapus. Tombol Download CV disembunyikan.")) {
                              setContent((c) => ({ ...c, cvUrl: "" }));
                              await removeFromStorage(oldUrl);
                            }
                          }}
                        >
                          Hapus CV
                        </button>
                      )}
                    </div>
                  </Field>
                </div>

                <h3 className="mt-7 font-display text-3xl font-extrabold uppercase">Keahlian per topik</h3>
                <div className="mt-4 grid gap-3">
                  {skillDrafts.map(([topic, itemsText], i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.6fr_auto]">
                      <input
                        value={topic}
                        aria-label="Nama topik"
                        onChange={(e) => {
                          const entries = [...skillDrafts];
                          entries[i] = [e.target.value, itemsText];
                          setSkillDrafts(entries);
                        }}
                        className={`${inputCls} font-mono text-sm`}
                      />
                      <input
                        value={itemsText}
                        aria-label="Isi keahlian, pisah koma"
                        onChange={(e) => {
                          const entries = [...skillDrafts];
                          entries[i] = [topic, e.target.value];
                          setSkillDrafts(entries);
                        }}
                        className={inputCls}
                        placeholder="Laravel, PHP, Next.js"
                      />
                      <button
                        type="button"
                        className={ghostBtnCls}
                        onClick={() => setSkillDrafts(skillDrafts.filter((_, j) => j !== i))}
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ghostBtnCls}
                    onClick={() => setSkillDrafts([...skillDrafts, [`topik-${skillDrafts.length + 1}`, ""]])}
                  >
                    + Tambah topik
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className={btnCls}
                    onClick={async () => {
                      const cleaned: [string, string[]][] = skillDrafts
                        .map(([topic, itemsText]): [string, string[]] => [
                          topic.trim(),
                          itemsText.split(",").map((x) => x.trim()).filter(Boolean),
                        ])
                        .filter(([topic]) => topic);
                      const skills = Object.fromEntries(cleaned);
                      if (await saveContent({ skills }, "Skills tersimpan.")) {
                        setContent((c) => ({ ...c, skills }));
                        setSkillDrafts(cleaned.map(([topic, items]) => [topic, items.join(", ")]));
                      }
                    }}
                  >
                    Simpan skills
                  </button>
                </div>
              </section>
            )}

            {tab === "Kontak" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Kontak &amp; sosial</h2>
                <div className="mt-5 grid gap-4">
                  <Field label="TEKS KONTAK (DI BAWAH JUDUL)">
                      <textarea rows={2} value={content.contactText} onChange={(e) => setContent((c) => ({ ...c, contactText: e.target.value }))} className={inputCls} />
                    </Field>
                    <Field label="EMAIL TUJUAN TOMBOL MULAI NGOBROL">
                    <input
                      type="email"
                      value={content.contactEmail}
                      onChange={(e) => setContent((c) => ({ ...c, contactEmail: e.target.value }))}
                      className={inputCls}
                    />
                  </Field>
                  {content.socials.map((social, i) => (
                    <div key={social.platform} className="flex flex-wrap items-center gap-2">
                      <span className="w-24 font-mono text-xs font-bold capitalize">{social.platform}</span>
                      <input
                        value={social.url}
                        aria-label={`URL ${social.platform}`}
                        placeholder="https://…"
                        onChange={(e) =>
                          setContent((c) => ({
                            ...c,
                            socials: c.socials.map((s, j) => (j === i ? { ...s, url: e.target.value } : s)),
                          }))
                        }
                        className={`${inputCls} min-w-52 flex-1`}
                      />
                      <label className="flex items-center gap-2 font-mono text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={social.active}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              socials: c.socials.map((s, j) => (j === i ? { ...s, active: e.target.checked } : s)),
                            }))
                          }
                          className="h-5 w-5 accent-[#65a30d]"
                        />
                        tampil
                      </label>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className={`${btnCls} mt-5`}
                  onClick={() =>
                    saveContent(
                      { contact_text: content.contactText, contact_email: content.contactEmail, socials: content.socials },
                      "Kontak tersimpan.",
                    )
                  }
                >
                  Simpan kontak
                </button>
              </section>
            )}

            {tab === "Footer & Dock" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Footer &amp; dock</h2>
                <div className="mt-5">
                  <Field label="TITLE WEB (JUDUL TAB BROWSER)">
                    <input value={content.siteTitle} onChange={(e) => setContent((c) => ({ ...c, siteTitle: e.target.value }))} className={inputCls} />
                  </Field>
                  <p className="mt-2 text-xs opacity-70">Dipakai di semua tema. Tema event/musim hanya menambahkan ikon di depannya.</p>
                  <div className="mt-4">
                    <Field label="TITLE PANEL (JUDUL TAB LOGIN/PANEL)">
                      <input value={content.panelTitle} onChange={(e) => setContent((c) => ({ ...c, panelTitle: e.target.value }))} className={inputCls} />
                    </Field>
                  </div>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <Field label="FOOTER KIRI">
                    <input value={footerParts[0] ?? ""} onChange={(e) => setFooterPart(0, e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="FOOTER TENGAH">
                    <input value={footerParts[1] ?? ""} onChange={(e) => setFooterPart(1, e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="FOOTER KANAN">
                    <input value={footerParts[2] ?? ""} onChange={(e) => setFooterPart(2, e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["work", "DOCK: KARYA"],
                      ["about", "DOCK: ABOUT"],
                      ["skills", "DOCK: RESUME"],
                      ["contact", "DOCK: KONTAK"],
                    ] as const
                  ).map(([key, label]) => (
                    <Field key={key} label={label}>
                      <input
                        value={content.dockLabels[key]}
                        onChange={(e) =>
                          setContent((c) => ({ ...c, dockLabels: { ...c.dockLabels, [key]: e.target.value } }))
                        }
                        className={inputCls}
                      />
                    </Field>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className={`${btnCls} mt-5`}
                  onClick={() =>
                    saveContent(
                      { site_title: content.siteTitle, panel_title: content.panelTitle, footer_text: content.footerText, dock_labels: content.dockLabels },
                      "Footer & dock tersimpan.",
                    )
                  }
                >
                  Simpan footer &amp; dock
                </button>
              </section>
            )}

            {tab === "Akun" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Akun admin</h2>
                <p className="mt-1 font-semibold text-[var(--muted)]">
                  Login sebagai <b>{sessionEmail}</b>. Perubahan di sini sinkron langsung ke Supabase Auth.
                </p>
                <div data-save-scope className="mt-6 border-t-2 border-dashed border-[var(--muted)]/40 pt-5">
                  <h3 className="font-display text-2xl font-extrabold uppercase">Ganti password</h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field label="PASSWORD BARU">
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} autoComplete="new-password" />
                    </Field>
                    <Field label="KONFIRMASI PASSWORD BARU">
                      <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputCls} autoComplete="new-password" />
                    </Field>
                  </div>
                  <button type="button" disabled={busy} className={`${btnCls} mt-4`} onClick={handleChangePassword}>
                    Simpan password
                  </button>
                </div>
                <div data-save-scope className="mt-6 border-t-2 border-dashed border-[var(--muted)]/40 pt-5">
                  <h3 className="font-display text-2xl font-extrabold uppercase">Ganti email login</h3>
                  <div className="mt-4">
                    <Field label="EMAIL BARU">
                      <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className={inputCls} autoComplete="email" placeholder="email@baru.com" />
                    </Field>
                  </div>
                  <p className="mt-2 text-xs opacity-70">Supabase mengirim link konfirmasi ke email baru. Email login berubah setelah link diklik.</p>
                  <button type="button" disabled={busy} className={`${btnCls} mt-4`} onClick={handleChangeEmail}>
                    Simpan email
                  </button>
                </div>
                <div className="mt-6 border-t-2 border-dashed border-[var(--muted)]/40 pt-5">
                  <button type="button" onClick={handleLogout} className={ghostBtnCls}>
                    Logout
                  </button>
                </div>
              </section>
            )}

            {tab === "Tema" && (
              <section className={cardCls}>
                <h2 className="font-display text-4xl font-extrabold uppercase">Tema</h2>
                <p className="mt-1 font-semibold text-[var(--muted)]">
                  Klik kartu = langsung aktif di situs publik, login, dan panel. Tombol Preview hanya
                  mengubah panel ini, tanpa menyimpan.
                </p>
                <div className="mt-4 rounded-2xl border-2 border-[var(--line)] bg-[var(--card)] px-4 py-3 font-semibold text-[var(--ink)]">
                  <p>
                    Mode: <b>{setting === "auto" ? "Otomatis (jadwal)" : "Manual"}</b> · Tema efektif
                    sekarang: <b>{THEME_LABELS[activeTheme]}</b>
                    {previewTheme ? (
                      <>
                        {" "}· sedang preview <b>{THEME_LABELS[previewTheme]}</b>
                      </>
                    ) : null}
                  </p>
                  <p className="mt-1 text-sm opacity-80">
                    Jadwal berlapis, event menang atas musim: Natal 20–26 Des · Ramadan · Lebaran
                    1–3 Syawal · Idul Adha 10–13 Zulhijah · Valentine 13–14 Feb · 17 Agustus
                    10–17 Agu · Halloween 30–31 Okt · musim Spring Mar–Mei,
                    Summer Jun–Agu, Autumn Sep–Nov, Winter Des–Feb (Natal tetap menang 20–26 Des). Tema F1 manual saja, tidak ikut jadwal otomatis — nyalakan sendiri pas weekend balapan. Berikutnya:
                    tema {clock ? THEME_LABELS[clock.nextTheme] : "…"}{" "}
                    mulai {clock ? formatJakartaDate(clock.nextDate) : "…"} (menurut kalender Hijriah,
                    bisa beda sehari dari ketetapan pemerintah).
                  </p>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(
                    [
                      {
                        name: "auto" as ThemeSetting,
                        previewOf: clock?.scheduled ?? "default",
                        title: "🗓 Otomatis",
                        desc: `Ikut jadwal event. Sekarang: ${clock ? THEME_LABELS[clock.scheduled] : "…"}.`,
                        preview: "bg-[linear-gradient(135deg,#f6f1e7,#fde68a_55%,#166534)] text-[#171a17]",
                      },
                      {
                        name: "default" as ThemeSetting,
                        previewOf: "default" as ThemeName,
                        title: "Default",
                        desc: "Cream lime, identitas sehari-hari.",
                        preview: "bg-[linear-gradient(135deg,#f6f1e7,#bef264)] text-[#171a17]",
                      },
                      {
                        name: "natal" as ThemeSetting,
                        previewOf: "natal" as ThemeName,
                        title: "🎄 Natal",
                        desc: "Merah pinus pure + salju turun.",
                        preview: "bg-[linear-gradient(180deg,#7f1d1d,#14532d)] text-white",
                      },
                      {
                        name: "ramadan" as ThemeSetting,
                        previewOf: "ramadan" as ThemeName,
                        title: "☾ Ramadan",
                        desc: "Zamrud malam + sabit emas.",
                        preview: "bg-[linear-gradient(180deg,#022c22,#065f46)] text-[#fde68a]",
                      },
                      {
                        name: "lebaran" as ThemeSetting,
                        previewOf: "lebaran" as ThemeName,
                        title: "🌙 Lebaran",
                        desc: "Hijau ketupat + emas, ketupat jatuh pelan.",
                        preview: "bg-[linear-gradient(180deg,#14532d,#166534)] text-[#fde68a]",
                      },
                      {
                        name: "valentine" as ThemeSetting,
                        previewOf: "valentine" as ThemeName,
                        title: "💗 Valentine",
                        desc: "Pink merah + hati jatuh. Event 13–14 Feb.",
                        preview: "bg-[linear-gradient(180deg,#831843,#be185d)] text-white",
                      },
                      {
                        name: "agustus" as ThemeSetting,
                        previewOf: "agustus" as ThemeName,
                        title: "🇮🇩 17 Agustus",
                        desc: "Merah putih pure + confetti. Event 10–17 Agu.",
                        preview: "bg-[linear-gradient(180deg,#dc2626,#991b1b)] text-white",
                      },
                      {
                        name: "adha" as ThemeSetting,
                        previewOf: "adha" as ThemeName,
                        title: "🌙 Idul Adha",
                        desc: "Cokelat tanah + emas. Event 10–13 Zulhijah.",
                        preview: "bg-[linear-gradient(180deg,#3b2f1a,#78350f)] text-[#fde68a]",
                      },
                      {
                        name: "halloween" as ThemeSetting,
                        previewOf: "halloween" as ThemeName,
                        title: "🎃 Halloween",
                        desc: "Hitam ungu oranye + labu. Event 30–31 Okt.",
                        preview: "bg-[linear-gradient(180deg,#18181b,#3b0764)] text-[#fdba74]",
                      },
                      {
                        name: "spring" as ThemeSetting,
                        previewOf: "spring" as ThemeName,
                        title: "🌸 Spring",
                        desc: "Sakura pink + hijau muda. Musim Mar–Mei.",
                        preview: "bg-[linear-gradient(180deg,#fdf2f8,#fbcfe8)] text-[#500724]",
                      },
                      {
                        name: "summer" as ThemeSetting,
                        previewOf: "summer" as ThemeName,
                        title: "☀️ Summer",
                        desc: "Kuning matahari + biru laut. Musim Jun–Agu.",
                        preview: "bg-[linear-gradient(180deg,#fef08a,#7dd3fc)] text-[#082f49]",
                      },
                      {
                        name: "autumn" as ThemeSetting,
                        previewOf: "autumn" as ThemeName,
                        title: "🍂 Autumn",
                        desc: "Oranye cokelat + daun jatuh. Musim Sep–Nov.",
                        preview: "bg-[linear-gradient(180deg,#431407,#9a3412)] text-[#fed7aa]",
                      },
                      {
                        name: "winter" as ThemeSetting,
                        previewOf: "winter" as ThemeName,
                        title: "❄️ Winter",
                        desc: "Biru es + salju. Musim Des–Feb.",
                        preview: "bg-[linear-gradient(180deg,#082f49,#0c4a6e)] text-[#e0f2fe]",
                      },
                      {
                        name: "f1" as ThemeSetting,
                        previewOf: "f1" as ThemeName,
                        title: "🏁 F1",
                        desc: "Hitam karbon + merah F1 + bendera finis. Manual saja, buat weekend balapan.",
                        preview: "bg-[linear-gradient(135deg,#0b0b0f_55%,#e10600)] text-white",
                      },
                    ]
                  ).map((option) => (
                    <div
                      key={option.name}
                      className={`overflow-hidden rounded-[18px] border-2 border-[var(--line)] text-left shadow-[5px_5px_0_var(--line)] ${option.preview} ${
                        setting === option.name ? "outline-4 outline-[var(--accent)]" : ""
                      }`}
                    >
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changeTheme(option.name)}
                        aria-pressed={setting === option.name}
                        className="block w-full p-5 text-left transition hover:-translate-y-0.5"
                      >
                        <span className="font-display text-3xl font-extrabold uppercase">{option.title}</span>
                        <span className="mt-1 block text-sm font-bold opacity-80">{option.desc}</span>
                        <span className="mt-3 inline-block rounded-full bg-black/25 px-3 py-1 font-mono text-[11px] font-bold text-white">
                          {setting === option.name ? "● AKTIF" : "Klik untuk aktifkan"}
                        </span>
                      </button>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          className="rounded-full border-2 border-current px-4 py-1.5 font-mono text-xs font-bold transition hover:-translate-y-0.5"
                          onClick={() =>
                            setPreviewTheme(previewTheme === option.previewOf ? null : option.previewOf)
                          }
                        >
                          {previewTheme === option.previewOf ? "Keluar preview" : "Preview di panel"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div data-save-scope className="mt-7 border-t-2 border-dashed border-[var(--muted)]/40 pt-5">
                  <h3 className="font-display text-3xl font-extrabold uppercase">Teks badge per tema</h3>
                  <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
                    Teks badge di kanan atas hero, mengikuti tema yang aktif.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {(Object.keys(DEFAULT_BADGE_TEXTS) as ThemeName[]).map((name) => (
                      <Field key={name} label={`BADGE ${THEME_LABELS[name].toUpperCase()}`}>
                        <input
                          value={content.badgeTexts[name]}
                          onChange={(e) =>
                            setContent((c) => ({
                              ...c,
                              badgeTexts: { ...c.badgeTexts, [name]: e.target.value },
                            }))
                          }
                          className={inputCls}
                        />
                      </Field>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    className={`${btnCls} mt-4`}
                    onClick={() => saveContent({ badge_texts: content.badgeTexts }, "Teks badge tersimpan.")}
                  >
                    Simpan teks badge
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
      {cropQueue && (
        <ImageCropper
          key={cropQueue.idx}
          file={cropQueue.files[cropQueue.idx]}
          aspect={cropQueue.kind === "profile" ? 20 / 7 : 16 / 9}
          aspectLabel={cropQueue.kind === "profile" ? "lebar ±2,9:1" : "16:9"}
          outW={1600}
          outH={cropQueue.kind === "profile" ? 560 : 900}
          title={cropQueue.kind === "profile" ? "Pangkas foto profil" : "Pangkas gambar karya"}
          positionLabel={
            cropQueue.files.length > 1 ? `Gambar ${cropQueue.idx + 1} dari ${cropQueue.files.length}` : undefined
          }
          onApply={(cropped) => advanceCropQueue(cropped)}
          onCancel={() => advanceCropQueue(null)}
        />
      )}
    </main>
  );
}
