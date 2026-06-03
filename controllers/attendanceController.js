const db = require('../db');

/**
 * Record attendance for the authenticated student using a barcode token.
 * @param {import('express').Request} req - Express request object. Body: { barcode_token }
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<import('express').Response>} JSON response with attendance result.
 */
const recordAttendance = async (req, res) => {
  const { barcode_token } = req.body;

  if (!barcode_token) {
    return res.status(400).json({ message: 'barcode_token is required' });
  }

  try {
    // 1. Find the session matching the barcode_token
    const sessionResult = await db.query(
      'SELECT id, barcode_expired_at, aktif FROM sesi_kelas WHERE barcode_token = $1',
      [barcode_token]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Token tidak ditemukan' });
    }

    const session = sessionResult.rows[0];

    // 2. Check if the session is still active
    if (!session.aktif) {
      return res.status(400).json({ message: 'Sesi sudah ditutup' });
    }

    // 3. Check if the barcode has expired
    if (new Date() > new Date(session.barcode_expired_at)) {
      return res.status(400).json({ message: 'Barcode sudah expired' });
    }

    // 4. Check if the student has already attended this session
    const duplicateCheck = await db.query(
      'SELECT id FROM absensi WHERE sesi_id = $1 AND mahasiswa_id = $2',
      [session.id, req.user.id]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ message: 'Anda sudah absen di sesi ini' });
    }

    // 5. Insert attendance record
    const result = await db.query(
      `INSERT INTO absensi (sesi_id, mahasiswa_id, waktu_hadir, status)
       VALUES ($1, $2, NOW(), 'hadir')
       RETURNING id, sesi_id, mahasiswa_id, waktu_hadir, status, created_at`,
      [session.id, req.user.id]
    );

    return res.status(201).json({
      message: 'Absensi berhasil dicatat',
      absensi: result.rows[0],
    });
  } catch (error) {
    console.error('Record attendance error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get attendance history for the authenticated student.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<import('express').Response>} JSON response with attendance history.
 */
const getMyAttendance = async (req, res) => {
  try {
    const historyResult = await db.query(
      `SELECT a.id, a.waktu_hadir, a.status, 
              s.mulai, s.selesai, 
              m.kode AS mata_kuliah_kode, m.nama AS mata_kuliah_nama 
       FROM absensi a
       JOIN sesi_kelas s ON a.sesi_id = s.id
       JOIN mata_kuliah m ON s.mata_kuliah_id = m.id
       WHERE a.mahasiswa_id = $1
       ORDER BY a.waktu_hadir DESC`,
      [req.user.id]
    );

    return res.json({
      message: 'Attendance history retrieved successfully',
      history: historyResult.rows,
    });
  } catch (error) {
    console.error('Get my attendance error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  recordAttendance,
  getMyAttendance,
};
