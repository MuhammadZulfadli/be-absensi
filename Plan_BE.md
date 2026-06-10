# Plan_BE — Backend Express.js

Tech stack: **Express.js** · **PostgreSQL** · **JWT**

---

## Arsitektur Backend

```
┌─────────────────────────────────────────────────────────┐
│                    Express.js Server                    │
│                                                         │
│   ┌─────────────┐  ┌─────────────┐  ┌───────────────┐  │
│   │ Auth Routes │  │  API Routes │  │  Middleware   │  │
│   │ /auth/*     │  │  /api/*     │  │  JWT · Role   │  │
│   └─────────────┘  └─────────────┘  └───────────────┘  │
│                          │                              │
└──────────────────────────┼──────────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │     PostgreSQL DB      │
              │                        │
              │  users                 │
              │  mata_kuliah           │
              │  sesi_kelas            │
              │  absensi               │
              └────────────────────────┘
```

---

## Struktur Database

```
┌─────────────────────────────────────────────────────────┐
│  users                                                  │
│  ─────────────────────────────────────────────────────  │
│  id            UUID        PK                           │
│  nim_nip       VARCHAR     NIM (mhs) / NIP (dosen)      │
│  nama          VARCHAR                                  │
│  email         VARCHAR     UNIQUE                       │
│  password_hash VARCHAR                                  │
│  role          ENUM        'mahasiswa' | 'dosen'        │
│  created_at    TIMESTAMP                                │
└───────────────────────┬─────────────────────────────────┘
                        │ 1 : N
┌───────────────────────▼─────────────────────────────────┐
│  mata_kuliah                                            │
│  ─────────────────────────────────────────────────────  │
│  id            UUID        PK                           │
│  kode          VARCHAR                                  │
│  nama          VARCHAR                                  │
│  dosen_id      UUID        FK → users.id                │
│  sks           INTEGER                                  │
│  created_at    TIMESTAMP                                │
└───────────────────────┬─────────────────────────────────┘
                        │ 1 : N
┌───────────────────────▼─────────────────────────────────┐
│  sesi_kelas                                             │
│  ─────────────────────────────────────────────────────  │
│  id                 UUID       PK                       │
│  mata_kuliah_id     UUID       FK → mata_kuliah.id      │
│  mulai              TIMESTAMP                           │
│  selesai            TIMESTAMP                           │
│  barcode_token      VARCHAR    UNIQUE                   │
│  barcode_expired_at TIMESTAMP                           │
│  aktif              BOOLEAN                             │
│  created_at         TIMESTAMP                           │
└───────────────────────┬─────────────────────────────────┘
                        │ 1 : N
┌───────────────────────▼─────────────────────────────────┐
│  absensi                                                │
│  ─────────────────────────────────────────────────────  │
│  id              UUID      PK                           │
│  sesi_id         UUID      FK → sesi_kelas.id           │
│  mahasiswa_id    UUID      FK → users.id                │
│  waktu_hadir     TIMESTAMP                              │
│  status          ENUM      'hadir' | 'izin' | 'alpha'   │
│  created_at      TIMESTAMP                              │
└─────────────────────────────────────────────────────────┘
```

> Constraint penting: `(sesi_id, mahasiswa_id)` di tabel `absensi` harus UNIQUE
> untuk mencegah mahasiswa absen lebih dari sekali di sesi yang sama.

---

## Alur Mekanisme Barcode (Referensi Backend)

```
DOSEN                    BACKEND                      MAHASISWA
  │                         │                              │
  │── POST /sesi ──────────►│                              │
  │                         │── Generate barcode_token     │
  │                         │   UUID + set expired_at      │
  │◄─ return barcode_token ─│                              │
  │                         │                              │
  │                         │◄── POST /absensi ────────────│
  │                         │    { barcode_token, JWT }    │
  │                         │                              │
  │                         │── Validasi:                  │
  │                         │   ✓ Token ada di DB?         │
  │                         │   ✓ Belum expired?           │
  │                         │   ✓ Belum absen di sesi ini? │
  │                         │                              │
  │                         │── Jika valid → INSERT absensi│
  │                         │── Jika tidak → return error  │
  │                         │                              │
  │◄── GET /sesi/:id/absensi│                              │
  │    (rekap real-time) ───│                              │
```

---

## BE-01 · Setup Project

Inisialisasi project Express.js dan koneksi database.

- Init project Node.js, install Express dan dependency utama
- Setup koneksi PostgreSQL via environment variable (`.env`)
- Struktur folder: `routes/`, `controllers/`, `middleware/`, `db/`
- Tambahkan `.gitignore` dan `README.md`

---

## BE-02 · Database Migration

Buat migration script untuk seluruh tabel berdasarkan skema di atas.

- Buat tabel `users`, `mata_kuliah`, `sesi_kelas`, `absensi` secara berurutan
- Tambahkan UNIQUE constraint `(sesi_id, mahasiswa_id)` di tabel `absensi`
- Sertakan script seeder untuk data dummy dosen & mahasiswa

---

## BE-03 · Auth

Implementasi login dan proteksi route via JWT.

- `POST /auth/login` — validasi email + password, return JWT berisi `id` dan `role`
- Middleware `verifyToken` — cek dan decode JWT di setiap request
- Middleware `requireRole(role)` — batasi akses berdasarkan role (`dosen` / `mahasiswa`)

---

## BE-04 · Manajemen Mata Kuliah

CRUD mata kuliah, hanya bisa diakses dosen.

- `GET /mata-kuliah` — list mata kuliah milik dosen yang login
- `POST /mata-kuliah` — tambah mata kuliah baru
- `PUT /mata-kuliah/:id` — edit mata kuliah
- `DELETE /mata-kuliah/:id` — hapus mata kuliah

> **[ISSUE]** Response `GET /mata-kuliah` wajib menyertakan status sesi terakhir
> tiap mata kuliah. Lakukan JOIN ke tabel `sesi_kelas` dan sertakan field:
> `sesi_status` (`aktif` / `selesai` / `belum_ada_sesi`) dan `sesi_terakhir_at`.
> Field ini digunakan frontend untuk menampilkan penanda status di daftar mata kuliah.

---

## BE-05 · Sesi Kelas & Generate Barcode

Dosen membuka sesi yang menghasilkan barcode unik.

- `POST /sesi` — buat sesi baru, generate `barcode_token` (UUID), set `expired_at` (30 menit dari waktu buka)
- `GET /sesi/:id/barcode` — ambil token aktif untuk ditampilkan sebagai QR code
- `PATCH /sesi/:id/tutup` — tutup sesi secara manual (set `aktif = false`)


> **[BUG FIX]** Sebelum INSERT sesi baru, backend wajib mengecek apakah sudah ada
> sesi dengan `mata_kuliah_id` yang sama dan `aktif = true`. Jika ada, tolak request
> dan return error `409 Conflict` dengan pesan yang jelas. Sesi baru hanya boleh
> dibuat setelah sesi sebelumnya ditutup (manual atau expired).

---

## BE-06 · Absensi via Barcode

Validasi scan barcode dan catat kehadiran mahasiswa.

- `POST /absensi` — terima `barcode_token` dari mahasiswa, jalankan validasi:
  1. Token ditemukan di DB
  2. Sesi masih aktif dan belum expired
  3. Mahasiswa belum absen di sesi yang sama
- Jika valid → INSERT ke tabel `absensi`, return sukses
- Jika tidak valid → return pesan error yang spesifik

---

## BE-07 · Laporan & Rekap

Endpoint untuk kebutuhan laporan dosen dan riwayat mahasiswa.

- `GET /sesi/:id/absensi` — daftar mahasiswa hadir di satu sesi (untuk dosen)
- `GET /mata-kuliah/:id/rekap` — rekap kehadiran seluruh sesi per mata kuliah (untuk dosen)
- `GET /absensi/saya` — riwayat absensi mahasiswa yang sedang login

---

## BE-08 · Testing & Deployment

Pastikan semua endpoint berjalan sebelum deploy.

- Test manual seluruh endpoint (login, buka sesi, scan, rekap)
- Pastikan validasi barcode menangani semua kasus edge (expired, duplikasi, token salah)
- Pastikan middleware role bekerja benar (dosen tidak bisa akses route mahasiswa, dan sebaliknya)
- Deploy ke platform pilihan (Railway, Render, VPS) dengan environment variable production
