import type { ThemeName, ThemeSetting } from "@/data/content";

export const THEME_LABELS: Record<ThemeName, string> = {
  default: "Default",
  natal: "Natal",
  ramadan: "Ramadan",
  lebaran: "Lebaran",
  valentine: "Valentine",
  agustus: "17 Agustus",
  adha: "Idul Adha",
  halloween: "Halloween",
  spring: "Spring",
  summer: "Summer",
  autumn: "Autumn",
  winter: "Winter",
  f1: "F1",
};

function jakartaParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function hijriParts(date: Date): { month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic", {
      timeZone: "Asia/Jakarta",
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return { month: get("month"), day: get("day") };
  } catch {
    return { month: 0, day: 0 };
  }
}

/** Tema menurut jadwal pada tanggal tertentu (zona Asia/Jakarta). */
export function scheduledTheme(date: Date = new Date()): ThemeName {
  const { month, day } = jakartaParts(date);
  const hijri = hijriParts(date);
  // Event menang atas musim.
  if (month === 12 && day >= 20 && day <= 26) return "natal";
  if (hijri.month === 9) return "ramadan"; // 1-29/30 Ramadan
  if (hijri.month === 10 && hijri.day >= 1 && hijri.day <= 3) return "lebaran"; // 1-3 Syawal
  if (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13) return "adha"; // 10-13 Zulhijah
  if (month === 2 && day >= 13 && day <= 14) return "valentine";
  if (month === 8 && day >= 10 && day <= 17) return "agustus";
  if (month === 10 && day >= 30) return "halloween";
  // Musim jadi latar.
  if (month === 12 || month === 1 || month === 2) return "winter"; // meteorologi: Des-Feb, Natal tetap menang 20-26 Des
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "default";
}

/** Override manual menang; 'auto' mengikuti jadwal. */
export function effectiveTheme(setting: ThemeSetting, date: Date = new Date()): ThemeName {
  return setting === "auto" ? scheduledTheme(date) : setting;
}

export function parseThemeSetting(value: unknown): ThemeSetting {
  const valid: ThemeSetting[] = [
    "auto", "default", "natal", "ramadan", "lebaran", "valentine", "agustus",
    "adha", "halloween", "spring", "summer", "autumn", "winter", "f1",
  ];
  return valid.includes(value as ThemeSetting) ? (value as ThemeSetting) : "default";
}

/** Jadwal tema berikutnya setelah hari ini (untuk ditampilkan di panel). */
export function nextScheduledChange(from: Date = new Date()): { theme: ThemeName; date: Date } {
  const current = scheduledTheme(from);
  for (let i = 1; i <= 400; i++) {
    const d = new Date(from.getTime() + i * 24 * 60 * 60 * 1000);
    const t = scheduledTheme(d);
    if (t !== current) return { theme: t, date: d };
  }
  return { theme: "default", date: from };
}

export function formatJakartaDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
