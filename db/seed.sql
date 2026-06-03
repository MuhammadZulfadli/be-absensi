-- Seed data for users (dosen and mahasiswa)
-- Note: password_hash values are hashed representations of 'password123'
INSERT INTO users (id, nim_nip, nama, email, password_hash, role) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', '198001012005011001', 'Dr. Ir. Budi Rahardjo, M.T.', 'budi.rahardjo@dosen.univ.ac.id', '$2b$10$C/V4wyto/DkS/WoU8avihOFmcu1R0ro0yT42p0sqzyB56XfFYqUMy', 'dosen'),
('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', '2201010001', 'Adit Prasetyo', 'adit.prasetyo@mahasiswa.univ.ac.id', '$2b$10$C/V4wyto/DkS/WoU8avihOFmcu1R0ro0yT42p0sqzyB56XfFYqUMy', 'mahasiswa'),
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', '2201010002', 'Citra Lestari', 'citra.lestari@mahasiswa.univ.ac.id', '$2b$10$C/V4wyto/DkS/WoU8avihOFmcu1R0ro0yT42p0sqzyB56XfFYqUMy', 'mahasiswa')
ON CONFLICT (nim_nip) DO NOTHING;

-- Seed data for mata_kuliah
INSERT INTO mata_kuliah (id, kode, nama, dosen_id, sks) VALUES
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'IF1234', 'Pemrograman Web', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 3),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'IF5678', 'Basis Data', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 4)
ON CONFLICT (kode) DO NOTHING;
