-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop tables if they exist to allow clean migration runs (useful for development)
DROP TABLE IF EXISTS absensi CASCADE;
DROP TABLE IF EXISTS sesi_kelas CASCADE;
DROP TABLE IF EXISTS mata_kuliah CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nim_nip VARCHAR(50) UNIQUE NOT NULL,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('mahasiswa', 'dosen')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create mata_kuliah table
CREATE TABLE mata_kuliah (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode VARCHAR(50) UNIQUE NOT NULL,
    nama VARCHAR(100) NOT NULL,
    dosen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sks INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create sesi_kelas table
CREATE TABLE sesi_kelas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mata_kuliah_id UUID NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    mulai TIMESTAMP NOT NULL,
    selesai TIMESTAMP NOT NULL,
    barcode_token VARCHAR(255) UNIQUE,
    barcode_expired_at TIMESTAMP,
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create absensi table
CREATE TABLE absensi (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sesi_id UUID NOT NULL REFERENCES sesi_kelas(id) ON DELETE CASCADE,
    mahasiswa_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    waktu_hadir TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'hadir' CHECK (status IN ('hadir', 'izin', 'alpha')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_sesi_mahasiswa UNIQUE (sesi_id, mahasiswa_id)
);
