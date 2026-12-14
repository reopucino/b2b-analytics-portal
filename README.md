# B2B Client & Analytics Portal

Aplikasi portal multi-tenant B2B untuk mengelola proyek widget, kunci API (*API Key*), simulasi integrasi eksternal, serta analitik interaksi pengunjung secara *real-time*.

- **Live Demo:** [https://b2b-analytics-portal.vercel.app/](https://b2b-analytics-portal.vercel.app/)
- **Tech Stack:** React, TypeScript, Vite (Oxlint), Tailwind CSS, Supabase (PostgreSQL, Auth, Edge Functions)

## Fitur Utama

1. **Autentikasi Klien & Isolasi Data Multi-Tenant**
   - Registrasi, login, dan proteksi rute berbasis Supabase Auth (JWT) serta `AuthContext`.
   - Sinkronisasi otomatis akun baru dari `auth.users` ke `public.profiles` menggunakan PostgreSQL Trigger (`on_auth_user_created`).
   - Seluruh data tabel dilindungi *Row Level Security* (RLS) sehingga klien hanya dapat mengakses proyek, kunci API, dan analitik miliknya sendiri.

2. **Manajemen Proyek & Kustomisasi Widget Real-Time**
   - CRUD proyek beserta pengaturan daftar `allowed_domains` dan status aktif/nonaktif proyek.
   - Panel kustomisasi visual widget (`theme`, `accentColor`, `position`, `title`) dengan *live preview* instan sebelum disimpan ke kolom `jsonb`.

3. **Manajemen API Key & Backend Serverless**
   - Generasi kunci `pk_live_...` menggunakan Web Crypto API di browser; kunci asli hanya ditampilkan satu kali, sementara database hanya menyimpan `key_prefix` dan hasil *one-way hash* SHA-256 (`key_hash`).
   - Fitur *revoke* API key dan pelacakan waktu pakai terakhir (`last_used_at`).
   - Halaman **Widget Simulator (`/simulator`)** untuk menguji integrasi lintas domain menggunakan 2 Supabase Edge Functions (`widget-init` dan `track-event`).

4. **Analytics Dashboard (Server-Side Aggregation)**
   - Perhitungan metrik langsung di level database melalui PostgreSQL RPC (`get_analytics_summary`) tanpa menarik ribuan log mentah ke browser.
   - Menggunakan `generate_series` dan `LEFT JOIN` (zona waktu `Asia/Jakarta`) agar hari tanpa interaksi tetap tampil bernilai `0` di grafik.
   - Menampilkan 4 kartu KPI (*Impressions*, *Opened*, *CTA Clicks*, *CTR%*), filter rentang 7/14/30 hari, grafik tren harian, *Top 5 Halaman*, dan 10 log event terbaru.

## Arsitektur Keamanan

| Jalur Akses | Mekanisme Auth | Validasi Server |
| --- | --- | --- |
| Dashboard Privat (`/dashboard/*`) | JWT Supabase Auth | PostgreSQL RLS (`auth.uid() = owner_id`) & RPC `security invoker` |
| Integrasi Widget (`/simulator`) | Header `x-api-key` | Edge Function (`--no-verify-jwt`) + validasi hash SHA-256, status kunci, status proyek, & `allowed_domains` |

## Skema Database (PostgreSQL)

- `public.profiles` — data profil dan nama perusahaan klien (`id` → `auth.users.id`).
- `public.projects` — konfigurasi proyek, `allowed_domains` (`text[]`), dan `widget_config` (`jsonb`).
- `public.api_keys` — menyimpan `key_prefix`, `key_hash` (SHA-256, unik), `status` (`active` / `revoked`), dan `last_used_at`.
- `public.analytics_events` — log interaksi (`widget_loaded`, `widget_opened`, `cta_clicked`), `page_url`, dan `metadata` (`jsonb`).

Dilengkapi relasi `ON DELETE CASCADE` dan *index* untuk mempercepat pencarian kepemilikan proyek, validasi hash kunci API, serta agregasi analitik.

## Daftar Endpoint Utama

| Fitur | Method & Endpoint | Akses |
| --- | --- | --- |
| Auth & Profil | `/auth/v1/*`, `GET /rest/v1/profiles` | Publik / JWT (Owner) |
| Proyek | `GET/POST/PATCH/DELETE /rest/v1/projects` | JWT (Owner) |
| API Keys | `POST/PATCH /rest/v1/api_keys` | JWT (Owner) |
| Init Widget | `GET /functions/v1/widget-init` | Header `x-api-key` |
| Track Event | `POST /functions/v1/track-event` | Header `x-api-key` |
| Ringkasan Analitik | `POST /rest/v1/rpc/get_analytics_summary` | JWT (Owner) |

## Menjalankan Secara Lokal

1. Pastikan Node.js terpasang (pengembangan lokal memakai versi pada `.node-version`, yaitu `26.15.0`).
2. Install dependensi:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari proyek Supabase kamu.
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
5. *(Opsional jika menggunakan proyek Supabase baru)* Jalankan skema SQL (tabel, trigger, RLS, dan RPC `get_analytics_summary`), lalu deploy Edge Functions:
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF>
   npx supabase functions deploy widget-init track-event --no-verify-jwt
   ```

## Cuplikan Antarmuka
![login preview](/images/1.png "login preview")
![dashboard preview](/images/2.png "dashboard preview")
![widget editor preview](/images/3.png "widget editor preview")
![analytics preview](/images/4.png "analytics preview")