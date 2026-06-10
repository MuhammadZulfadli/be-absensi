# Issues — Web App Absensi

Tech stack: **Vue.js** (frontend) · **Express.js** (backend) · **PostgreSQL** (database)
Users: **Mahasiswa** (scan barcode) · **Dosen** (admin & laporan)

---

## Arsitektur Sistem

```
┌─────────────┐        ┌─────────────┐        ┌─────────────┐
│  Mahasiswa  │        │    Dosen    │        │             │
│  (scan QR)  │        │  (admin)    │        │             │
└──────┬──────┘        └──────┬──────┘        │             │
       │                      │               │             │
       ▼                      ▼               │             │
┌─────────────────────────────────────┐       │             │
│         Frontend — Vue.js (SPA)     │       │             │
│                                     │       │             │
│  • Halaman scan barcode             │       │             │
│  • Dashboard dosen                  │       │             │
│  • Laporan absensi                  │       │             │
│  • Login / auth                     │       │             │
└─────────────────┬───────────────────┘       │             │
                  │  REST API (JWT)            │             │
                  ▼                            │             │
┌─────────────────────────────────────┐       │             │
│        Backend — Express.js         │       │             │
│                                     │       │             │
│  • Auth middleware (JWT)            │       │             │
│  • Barcode generator & validator    │       │  PostgreSQL  │
│  • Kelas & sesi API                 │◄─────►│  Database    │
│  • Absensi API                      │       │             │
└─────────────────────────────────────┘       └─────────────┘
```

---

## Alur Mekanisme Barcode Absensi

```
DOSEN                              BACKEND                        MAHASISWA
  │                                   │                               │
  │── Buka sesi kelas ───────────────►│                               │
  │                                   │── Generate barcode_token      │
  │                                   │   (UUID + expired_at)         │
  │◄─ Tampilkan QR code di layar ─────│                               │
  │                                   │                               │
  │                                   │        Scan QR code ─────────►│
  │                                   │◄─ Kirim token + JWT ──────────│
  │                                   │                               │
  │                                   │── Validasi:                   │
  │                                   │   ✓ Token cocok?              │
  │                                   │   ✓ Belum expired?            │
  │                                   │   ✓ Belum absen hari ini?     │
  │                                   │                               │
  │                                   │── Jika valid:                 │
  │                                   │   Simpan record absensi ──────►│ Notif sukses
  │                                   │                               │
  │                                   │── Jika tidak valid:           │
  │                                   │                        ───────►│ Pesan error
  │                                   │                               │
  │◄─ Dashboard update real-time ─────│                               │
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
                        │ 1
                        │ mengajar
                        │ N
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
                        │ 1
                        │ punya
                        │ N
┌───────────────────────▼─────────────────────────────────┐
│  sesi_kelas                                             │
│  ─────────────────────────────────────────────────────  │
│  id                UUID      PK                         │
│  mata_kuliah_id    UUID      FK → mata_kuliah.id        │
│  mulai             TIMESTAMP                            │
│  selesai           TIMESTAMP                            │
│  barcode_token     VARCHAR   UNIQUE                     │
│  barcode_expired_at TIMESTAMP                           │
│  aktif             BOOLEAN                              │
│  created_at        TIMESTAMP                            │
└───────────────────────┬─────────────────────────────────┘
                        │ 1
                        │ tercatat di
                        │ N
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

> Constraint penting: kolom `(sesi_id, mahasiswa_id)` di tabel `absensi` harus UNIQUE
> untuk mencegah mahasiswa absen lebih dari sekali di sesi yang sama.

---

## ISSUE-01 · Setup Project & Environment

Inisialisasi struktur monorepo atau dua repo terpisah (frontend & backend).

- Init project Vue.js (Vite) untuk frontend
- Init project Express.js untuk backend
- Setup koneksi PostgreSQL (gunakan `.env` untuk credentials)
- Tambahkan `.gitignore`, `README.md` dasar, dan struktur folder awal

---

## ISSUE-02 · Database Schema & Migration

Buat skema database berdasarkan tabel berikut dan siapkan migration script.

Tabel yang dibutuhkan:
- `users` — menyimpan data mahasiswa & dosen (bedakan via kolom `role`)
- `mata_kuliah` — data mata kuliah, relasi ke dosen
- `sesi_kelas` — sesi per pertemuan, menyimpan `barcode_token` & `expired_at`
- `absensi` — record kehadiran mahasiswa per sesi

Gunakan UUID sebagai primary key. Sertakan `created_at` di setiap tabel.

---

## ISSUE-03 · Auth — Register & Login

Implementasi autentikasi untuk dua role: `mahasiswa` dan `dosen`.

- Endpoint `POST /auth/login` — validasi kredensial, return JWT
- Middleware verifikasi JWT untuk melindungi route yang butuh autentikasi
- Di frontend, simpan token dan handle redirect berdasarkan role setelah login
- Buat halaman login Vue yang terhubung ke endpoint ini

---

## ISSUE-04 · Manajemen Mata Kuliah (Dosen)

Dosen bisa mengelola mata kuliah yang diampu.

- Endpoint CRUD untuk mata kuliah (`GET`, `POST`, `PUT`, `DELETE`)
- Hanya dosen yang bisa mengakses endpoint ini (gunakan middleware role)
- Buat halaman manajemen mata kuliah di frontend (daftar + form tambah/edit)

---

## ISSUE-05 · Sesi Kelas & Generate Barcode (Dosen)

Dosen membuka sesi kelas yang menghasilkan barcode unik untuk absensi.

- Endpoint `POST /sesi` — buat sesi baru, generate `barcode_token` (UUID), set `expired_at` (misal 30 menit)
- Endpoint `GET /sesi/:id/barcode` — ambil data barcode aktif
- Endpoint `PATCH /sesi/:id/tutup` — tutup sesi secara manual
- Di frontend, tampilkan QR code dari token (gunakan library seperti `qrcode` atau `vue-qrcode`)
- Dashboard dosen menampilkan status sesi: aktif / tutup

---

## ISSUE-06 · Scan Barcode & Catat Absensi (Mahasiswa)

Mahasiswa melakukan scan barcode untuk mencatatkan kehadirannya.

- Halaman scan di frontend menggunakan kamera (gunakan `vue-qrcode-reader` atau library sejenis)
- Setelah scan, kirim `barcode_token` + JWT mahasiswa ke endpoint `POST /absensi`
- Backend memvalidasi: token cocok, belum expired, mahasiswa belum absen di sesi ini
- Jika valid → simpan record absensi, return sukses
- Jika tidak valid → return pesan error yang jelas (expired / sudah absen / token salah)
- Tampilkan feedback hasil scan di layar mahasiswa

---

## ISSUE-07 · Dashboard & Laporan Absensi (Dosen)

Dosen bisa melihat rekap kehadiran per sesi atau per mahasiswa.

- Endpoint `GET /sesi/:id/absensi` — daftar mahasiswa hadir di satu sesi
- Endpoint `GET /mata-kuliah/:id/rekap` — rekap kehadiran seluruh sesi per mata kuliah
- Di frontend, tampilkan data dalam bentuk tabel dengan info: nama, NIM, waktu hadir
- Tambahkan fitur export ke CSV

---

## ISSUE-08 · Halaman Riwayat Absensi (Mahasiswa)

Mahasiswa bisa melihat riwayat kehadirannya sendiri.

- Endpoint `GET /absensi/saya` — return list absensi milik mahasiswa yang login
- Tampilkan di frontend: mata kuliah, tanggal sesi, status hadir
- Data hanya bisa diakses oleh mahasiswa yang bersangkutan

---

## ISSUE-09 · Testing & Bug Fixing

Lakukan pengujian sebelum deploy.

- Test manual alur utama: login → buka sesi → scan barcode → cek rekap
- Pastikan validasi barcode berjalan benar (expired, duplikasi, token salah)
- Uji akses role: mahasiswa tidak bisa akses route dosen, dan sebaliknya
- Catat dan perbaiki bug yang ditemukan

---

## ISSUE-10 · Deployment

Deploy aplikasi ke environment production.

- Deploy backend Express ke server / platform pilihan (Railway, Render, VPS, dll.)
- Deploy frontend Vue ke static hosting (Vercel, Netlify, dll.) atau serve dari backend
- Setup environment variable production (database URL, JWT secret, dll.)
- Pastikan koneksi frontend → backend berjalan di domain production