# Backend Absensi

Aplikasi backend untuk sistem absensi menggunakan Express.js dan PostgreSQL.

## Prerequisites
- Node.js (v18 atau lebih baru disarankan)
- PostgreSQL

## Setup
1. Clone repositori ini
2. Salin file `.env.example` ke `.env` dan sesuaikan nilainya:
   `PORT=3000`
   `DATABASE_URL=postgres://username:password@localhost:5432/absensi`
   `JWT_SECRET=secret_key_anda`
3. Jalankan `npm install`
4. Jalankan `npm run dev` untuk development server

## Struktur Folder
- `server.js` - Entry point aplikasi
- `db/` - Konfigurasi koneksi database
- `routes/` - Definisi endpoint API
- `controllers/` - Logika bisnis dan handler
- `middleware/` - Middleware autentikasi dan authorisasi
