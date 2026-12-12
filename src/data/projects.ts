export type Project = {
  id: string;
  topic: string;
  badge: string;
  thumbLabel: string;
  thumbClass: string;
  thumbImageUrl?: string;
  images?: string[];
  linkUrl?: string;
  title: string;
  short: string;
  description: string;
  facts: [string, string][];
  tags: string[];
};

export const projects: Project[] = [
  {
    id: "kebun-sayur-csai",
    topic: "WEB APP · AI TERAPAN",
    badge: "LIVE ●",
    thumbLabel: "csaikebun.site.je",
    thumbClass: "bg-[linear-gradient(135deg,#d9f99d,#365314)]",
    title: "Kebun Sayur CSAI",
    short: "Toko online + AI customer service ber-fallback rule-based.",
    description:
      "Aplikasi toko Kebun Sayur Surabaya: katalog, kasir, stok, admin, pesanan online, dan AI customer service. Bagian saya adalah chat AI yang menjawab dari katalog, dengan fallback rule-based kalau LLM gagal, dan semua jawaban tercatat sumbernya.",
    facts: [
      ["role", "AI chat + integrasi"],
      ["stack", "Laravel · MySQL"],
      ["status", "sudah deploy"],
    ],
    tags: ["Laravel", "MySQL", "LLM API", "Rule-based fallback"],
  },
  {
    id: "fake-image-detection",
    topic: "DEEP LEARNING",
    badge: "95,08%",
    thumbLabel: "test accuracy · Xception",
    thumbClass: "bg-[linear-gradient(135deg,#99f6e4,#0f766e)]",
    title: "Fake Image Detection",
    short: "Wajah asli vs palsu/AI dengan transfer learning Xception.",
    description:
      "Klasifikasi wajah asli vs palsu/AI dengan Xception. Akurasi test standar 95,08% pada 6.000 gambar uji threshold 0,5 — angka apa adanya, bukan hasil tuning di data test. Kesalahan prediksi ditampilkan terbuka di confusion matrix.",
    facts: [
      ["model", "Xception"],
      ["framework", "TensorFlow / Keras"],
      ["evaluasi", "test set terpisah"],
    ],
    tags: ["Python", "TensorFlow", "Transfer learning", "CNN"],
  },
];

export const PAGE_SIZE = 6;
