export type ThemeName =
  | "default"
  | "natal"
  | "ramadan"
  | "lebaran"
  | "valentine"
  | "agustus"
  | "adha"
  | "halloween"
  | "spring"
  | "summer"
  | "autumn"
  | "winter"
  | "f1";
export type ThemeSetting = ThemeName | "auto";
export type BadgeTexts = Record<ThemeName, string>;

export const DEFAULT_BADGE_TEXTS: BadgeTexts = {
  default: "Open to learn & build",
  natal: "🎄 Merry Christmas",
  ramadan: "☾ Ramadan Kareem",
  lebaran: "Minal Aidin Wal Faizin",
  valentine: "💗 Happy Valentine",
  agustus: "🇮🇩 Dirgahayu Indonesia",
  adha: "Selamat Idul Adha",
  halloween: "🎃 Happy Halloween",
  spring: "🌸 Spring Season",
  summer: "☀️ Summer Season",
  autumn: "🍂 Autumn Season",
  winter: "❄️ Winter Season",
  f1: "🏁 Lights Out",
};

export type StickerItem = { label: string; color: string; inRole: boolean };
export type TerminalLine = { command: string; output: string };
export type SocialItem = { platform: string; url: string; active: boolean };
export type DockLabels = { work: string; about: string; skills: string; contact: string };

export type SiteContent = {
  theme: ThemeSetting;
  effectiveTheme: ThemeName;
  badgeTexts: BadgeTexts;
  siteTitle: string;
  panelTitle: string;
  heroKicker: string;
  heroSubcopy: string;
  workHeading: string;
  projectLabel: string;
  stickers: StickerItem[];
  aboutName: string;
  aboutText: string;
  profileImageUrl: string;
  terminalLines: TerminalLine[];
  skills: Record<string, string[]>;
  cvUrl: string;
  contactText: string;
  contactEmail: string;
  socials: SocialItem[];
  footerText: string;
  dockLabels: DockLabels;
};

export const SOCIAL_PLATFORMS = [
  "instagram",
  "github",
  "linkedin",
  "youtube",
  "tiktok",
  "whatsapp",
  "telegram",
] as const;

export const fallbackContent: SiteContent = {
  theme: "default",
  effectiveTheme: "default",
  badgeTexts: DEFAULT_BADGE_TEXTS,
  siteTitle: "Andi_ — Web Developer",
  panelTitle: "Panel — Andi_",
  heroKicker: "PORTFOLIO — WEB DEVELOPMENT",
  heroSubcopy:
    "Senang membangun aplikasi web dan mengeksplorasi teknologi AI buat menyelesaikan masalah nyata.",
  workHeading: "Katalog karya.",
  projectLabel: "Proyek",
  stickers: [
    { label: "Laravel", color: "bg-[#fde68a]", inRole: true },
    { label: "Next.js", color: "bg-[#99f6e4]", inRole: true },
    { label: "AI Terapan", color: "bg-[#fecdd3]", inRole: true },
    { label: "MySQL", color: "bg-[#bef264]", inRole: false },
  ],
  aboutName: "Andi Pangeran Akbar Al'muzammil",
  aboutText:
    "Fokus di web development dan AI terapan. Suka bikin sesuatu yang benar-benar kepakai, pelan-pelan tapi konsisten.",
  profileImageUrl: "",
  terminalLines: [
    { command: "whoami", output: "andi — web developer (student)" },
    {
      command: "cat fokus.txt",
      output: "senang membangun aplikasi web dan belajar teknologi baru, pelan-pelan tapi konsisten.",
    },
    { command: "ls karya/", output: "kebun-sayur-csai/  fake-image-detection/" },
    { command: "status", output: "sedang belajar Next.js · terbuka untuk kolaborasi" },
  ],
  skills: {
    "web-development": ["Laravel", "PHP", "HTML/CSS/JS", "Next.js"],
    database: ["MySQL"],
    "ai-terapan": ["LLM API integration", "rule-based chatbot"],
    "deep-learning": ["Python", "TensorFlow/Keras", "transfer learning"],
  },
  cvUrl: "",
  contactText: "Punya ide atau cuma mau ngobrol soal web dan teknologi? Kirim pesan aja, nanti kubalas.",
  contactEmail: "andipaa1501@gmail.com",
  socials: [
    { platform: "instagram", url: "https://www.instagram.com/mozzawe/", active: true },
    { platform: "github", url: "https://github.com/andipaa", active: true },
    { platform: "linkedin", url: "https://www.linkedin.com/in/andipaa-880b63455/", active: true },
    { platform: "youtube", url: "", active: false },
    { platform: "tiktok", url: "", active: false },
    { platform: "whatsapp", url: "", active: false },
    { platform: "telegram", url: "", active: false },
  ],
  footerText: "ANDI_ · Web Developer|Surabaya, Indonesia|© 2026 Andi Pangeran Akbar",
  dockLabels: { work: "Selected Work", about: "About Me", skills: "Resume", contact: "Contact Me" },
};

export const fallbackRoles = ["Web Developer", "Laravel Builder", "AI Terapan", "Next.js Learner"];
