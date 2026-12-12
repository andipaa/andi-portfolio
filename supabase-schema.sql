-- Portfolio Andi: skema lengkap panel edit
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  topic text not null default '',
  badge text not null default '',
  thumb_label text not null default '',
  thumb_class text not null default 'bg-[linear-gradient(135deg,#d9f99d,#365314)]',
  title text not null,
  short text not null default '',
  description text not null default '',
  facts jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.site_content (
  id int primary key default 1,
  theme text not null default 'default',
  hero_subcopy text not null default '',
  stickers jsonb not null default '[]'::jsonb,
  about_name text not null default '',
  about_text text not null default '',
  profile_image_url text not null default '',
  terminal_lines jsonb not null default '[]'::jsonb,
  skills jsonb not null default '{}'::jsonb,
  cv_url text not null default '',
  contact_email text not null default '',
  socials jsonb not null default '[]'::jsonb,
  footer_text text not null default '',
  dock_labels jsonb not null default '{}'::jsonb,
  constraint site_content_single_row check (id = 1)
);

alter table public.projects enable row level security;
alter table public.site_content enable row level security;

drop policy if exists "projects public read" on public.projects;
create policy "projects public read" on public.projects
  for select to anon, authenticated using (true);

drop policy if exists "projects owner write" on public.projects;
create policy "projects owner write" on public.projects
  for all to authenticated using (true) with check (true);

drop policy if exists "content public read" on public.site_content;
create policy "content public read" on public.site_content
  for select to anon, authenticated using (true);

drop policy if exists "content owner write" on public.site_content;
create policy "content owner write" on public.site_content
  for all to authenticated using (true) with check (true);

insert into public.site_content (
  id, theme, hero_subcopy, stickers, about_name, about_text,
  terminal_lines, skills, contact_email, socials, footer_text, dock_labels
) values (
  1,
  'default',
  'Mahasiswa D4 Manajemen Informatika UNESA yang senang membangun aplikasi web dan mengeksplorasi teknologi AI untuk menyelesaikan masalah nyata.',
  '[
    {"label":"Laravel","color":"bg-[#fde68a]","inRole":true},
    {"label":"Next.js","color":"bg-[#99f6e4]","inRole":true},
    {"label":"AI Terapan","color":"bg-[#fecdd3]","inRole":true},
    {"label":"MySQL","color":"bg-[#bef264]","inRole":false}
  ]'::jsonb,
  'Andi Pangeran Akbar Al''muzammil',
  'Mahasiswa D4 Manajemen Informatika, Fakultas Vokasi, Universitas Negeri Surabaya. Fokus web development dan AI terapan.',
  '[
    {"command":"whoami","output":"andi — web developer (student)"},
    {"command":"cat fokus.txt","output":"senang membangun aplikasi web dan belajar teknologi baru, pelan-pelan tapi konsisten."},
    {"command":"ls karya/","output":"kebun-sayur-csai/  fake-image-detection/"},
    {"command":"status","output":"sedang belajar Next.js · terbuka untuk kolaborasi"}
  ]'::jsonb,
  '{"web-development":["Laravel","PHP","HTML/CSS/JS","Next.js"],"database":["MySQL"],"ai-terapan":["LLM API integration","rule-based chatbot"],"deep-learning":["Python","TensorFlow/Keras","transfer learning"]}'::jsonb,
  'andipaa1501@gmail.com',
  '[
    {"platform":"instagram","url":"https://www.instagram.com/mozzawe/","active":true},
    {"platform":"github","url":"https://github.com/andipaa","active":true},
    {"platform":"linkedin","url":"https://www.linkedin.com/in/andipaa-880b63455/","active":true},
    {"platform":"youtube","url":"","active":false},
    {"platform":"tiktok","url":"","active":false},
    {"platform":"whatsapp","url":"","active":false}
  ]'::jsonb,
  'ANDI_ · Web Developer|Surabaya, Indonesia|© 2026 Andi Pangeran Akbar',
  '{"work":"Selected Work","about":"About Me","skills":"Resume","contact":"Contact Me"}'::jsonb
)
on conflict (id) do nothing;

insert into public.projects (topic, badge, thumb_label, thumb_class, title, short, description, facts, tags, sort_order)
select * from (values
  (
    'WEB APP · AI TERAPAN', 'LIVE ●', 'csaikebun.site.je',
    'bg-[linear-gradient(135deg,#d9f99d,#365314)]',
    'Kebun Sayur CSAI',
    'Toko online + AI customer service ber-fallback rule-based.',
    'Aplikasi toko Kebun Sayur Surabaya: katalog, kasir, stok, admin, pesanan online, dan AI customer service. Bagian saya adalah chat AI yang menjawab dari katalog, dengan fallback rule-based kalau LLM gagal, dan semua jawaban tercatat sumbernya.',
    '[["role","AI chat + integrasi"],["stack","Laravel · MySQL"],["status","sudah deploy"]]'::jsonb,
    '["Laravel","MySQL","LLM API","Rule-based fallback"]'::jsonb, 1
  ),
  (
    'DEEP LEARNING', '95,08%', 'test accuracy · Xception',
    'bg-[linear-gradient(135deg,#99f6e4,#0f766e)]',
    'Fake Image Detection',
    'Wajah asli vs palsu/AI dengan transfer learning Xception.',
    'Klasifikasi wajah asli vs palsu/AI dengan Xception. Akurasi test standar 95,08% pada 6.000 gambar uji threshold 0,5 — angka apa adanya, bukan hasil tuning di data test. Kesalahan prediksi ditampilkan terbuka di confusion matrix.',
    '[["model","Xception"],["framework","TensorFlow / Keras"],["evaluasi","test set terpisah"]]'::jsonb,
    '["Python","TensorFlow","Transfer learning","CNN"]'::jsonb, 2
  )
) as seed(topic, badge, thumb_label, thumb_class, title, short, description, facts, tags, sort_order)
where not exists (select 1 from public.projects);

-- Storage buat foto profil + CV
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media owner write" on storage.objects;
create policy "media owner write" on storage.objects
  for all to authenticated
  using (bucket_id = 'media')
  with check (bucket_id = 'media');
