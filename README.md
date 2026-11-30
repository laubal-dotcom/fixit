# 🔧 FixIt — Smart Facility Maintenance Management System

**Live demo:** https://fixit-laubal.vercel.app

Aplikasi web untuk mengelola laporan kerusakan fasilitas dan proses perbaikannya secara digital. Dibangun dengan **React + Vite + Tailwind CSS** di frontend dan **Supabase (PostgreSQL + Auth + Storage)** di backend.

## Fitur

- 🔐 **Autentikasi** — Login, registrasi, dan 3 role: **Admin**, **Pelapor**, **Teknisi**
- 📊 **Dashboard** — Statistik laporan, grafik status, tren 6 bulan, fasilitas paling sering rusak, rata-rata waktu perbaikan
- 📋 **Laporan Kerusakan** — Form laporan dengan upload foto (sebelum perbaikan), prioritas, dan filter lengkap
- 🏢 **Manajemen Fasilitas** — Data fasilitas + kategori, dengan **QR Code** per fasilitas
- 📷 **Scan QR** — Scan QR di lokasi langsung membuka form laporan dengan fasilitas terisi otomatis
- 👷 **Penugasan Teknisi** — Admin menugaskan teknisi; teknisi memperbarui status & menambah foto setelah perbaikan
- 🔄 **Alur Status** — `Menunggu → Diverifikasi → Ditugaskan → Diperbaiki → Selesai` (+ `Ditolak`)
- 📝 **Riwayat Perbaikan** — Timeline semua perubahan status, catatan teknisi, dan foto dokumentasi
- ⭐ **Rating** — Pelapor menilai kualitas perbaikan
- 🔔 **Notifikasi** — Notifikasi realtime saat status laporan berubah
- 📅 **Laporan Bulanan** — Rekap per bulan + export CSV
- 🗄️ **RLS** — Row Level Security: pelapor hanya melihat laporannya, teknisi hanya tugasnya, admin semuanya

## Quick Start

### 1. Setup Supabase

1. Buat project di [supabase.com](https://supabase.com)
2. Buka **SQL Editor**, jalankan `supabase/migrations/0001_init.sql`
3. Jalankan `supabase/seed.sql` untuk data demo (kategori, fasilitas, akun demo)

### 2. Setup Environment

```bash
cp .env.example .env
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
# (Project Settings → API di dashboard Supabase)
```

### 3. Run

```bash
npm install
npm run dev
```

Buka http://localhost:5173

## Akun Demo

| Role      | Email                  | Password      |
|-----------|------------------------|---------------|
| Admin     | admin@fixit.demo       | `Admin123!`   |
| Pelapor   | reporter@fixit.demo    | `Reporter123!`|
| Teknisi   | technician@fixit.demo  | `Tech123!`    |

## Struktur Database

| Tabel               | Fungsi |
|---------------------|--------|
| `profiles`          | Data pengguna + role (admin/reporter/technician) |
| `categories`        | Kategori kerusakan fasilitas |
| `facilities`        | Data fasilitas + lokasi + `qr_payload` |
| `reports`           | Laporan kerusakan (status, prioritas, foto sebelum) |
| `assignments`       | Penugasan teknisi ke laporan |
| `repair_histories`  | Timeline perbaikan, catatan, foto sesudah |
| `ratings`           | Rating kepuasan pelapor (1–5) |
| `notifications`     | Notifikasi perubahan status |

**Storage:** bucket `report-photos` (public) untuk foto kerusakan.

**Trigger:** `handle_new_user` membuat profile otomatis saat signup; `notify_status_change` mengirim notifikasi ke pelapor, teknisi, dan admin.

## Alur Kerja Status

```
pending ──verify──▶ verified ──assign──▶ assigned ──start──▶ in_progress ──repair──▶ repaired ──complete──▶ completed
   │                    │                                                                      │
   └──reject────────────┴──────────────────────────────────────────────────────────────────────┘
                                          ▼
                                       rejected
```

- **Admin**: verifikasi, tugaskan teknisi, tolak (dengan alasan), tandai selesai
- **Teknisi**: mulai perbaikan, selesai + foto setelah, tambah catatan
- **Pelapor**: buat laporan, pantau progres, beri rating setelah selesai

## Deploy ke Vercel

1. Push repo ke GitHub
2. Di [vercel.com](https://vercel.com): **Add New Project → Import** repo
3. Set environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Framework preset: **Vite** — build command `npm run build`, output `dist`
5. Deploy. Untuk SPA routing, tambahkan `vercel.json`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### Update QR Code setelah deploy

QR code menyimpan **path relatif** (`/report/new?facility=<id>`) — saat discan via kamera HP di domain produksi, tautan otomatis mengarah ke domain Vercel Anda. Tidak perlu update data di database.

## Tech Stack

React 18 · Vite · Tailwind CSS · React Router · Supabase JS · qrcode.react · html5-qrcode
