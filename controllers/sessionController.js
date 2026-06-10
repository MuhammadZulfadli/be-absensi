const db = require('../db');
const crypto = require('crypto');

/**
 * Create a new session for a course. Only dosen can create sessions for their courses.
 * @param {import('express').Request} req - Request with body { mata_kuliah_id, mulai?, selesai? }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const createSession = async (req, res) => {
  const { mata_kuliah_id, mulai, selesai } = req.body;

  if (!mata_kuliah_id) {
    return res.status(400).json({ message: 'mata_kuliah_id is required' });
  }

  try {
    // Verify course exists and belongs to this dosen
    const checkCourse = await db.query(
      'SELECT dosen_id FROM mata_kuliah WHERE id = $1',
      [mata_kuliah_id]
    );

    if (checkCourse.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (checkCourse.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this course' });
    }

    // Check if there's already an active session for this course
    const activeSessionCheck = await db.query(
      'SELECT id FROM sesi_kelas WHERE mata_kuliah_id = $1 AND aktif = TRUE',
      [mata_kuliah_id]
    );

    if (activeSessionCheck.rows.length > 0) {
      return res.status(409).json({ 
        message: 'Conflict: An active session already exists for this course. Please close the previous session before creating a new one.',
        active_session_id: activeSessionCheck.rows[0].id
      });
    }

    // Default dates
    const mulaiTime = mulai ? new Date(mulai) : new Date();
    const selesaiTime = selesai ? new Date(selesai) : new Date(mulaiTime.getTime() + 2 * 60 * 60 * 1000); // +2 hours

    // Generate token and expiration (+30 minutes from start)
    const barcodeToken = crypto.randomUUID();
    const barcodeExpiredAt = new Date(mulaiTime.getTime() + 30 * 60 * 1000);

    const result = await db.query(
      `INSERT INTO sesi_kelas (mata_kuliah_id, mulai, selesai, barcode_token, barcode_expired_at, aktif) 
       VALUES ($1, $2, $3, $4, $5, TRUE) 
       RETURNING id, mata_kuliah_id, mulai, selesai, barcode_token, barcode_expired_at, aktif, created_at`,
      [mata_kuliah_id, mulaiTime, selesaiTime, barcodeToken, barcodeExpiredAt]
    );

    return res.status(201).json({
      message: 'Session created successfully',
      session: result.rows[0],
    });
  } catch (error) {
    console.error('Create session error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get barcode token and status for a session owned by the authenticated dosen.
 * @param {import('express').Request} req - Request with params { id }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const getBarcode = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `SELECT s.*, m.dosen_id 
       FROM sesi_kelas s 
       JOIN mata_kuliah m ON s.mata_kuliah_id = m.id 
       WHERE s.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const session = result.rows[0];

    if (session.dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this session' });
    }

    const isExpired = new Date() > new Date(session.barcode_expired_at);

    return res.json({
      id: session.id,
      mata_kuliah_id: session.mata_kuliah_id,
      barcode_token: session.barcode_token,
      barcode_expired_at: session.barcode_expired_at,
      aktif: session.aktif,
      expired: isExpired,
    });
  } catch (error) {
    console.error('Get barcode error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Close a session (set aktif = false). Only the dosen owner may close it.
 * @param {import('express').Request} req - Request with params { id }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const closeSession = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `SELECT m.dosen_id 
       FROM sesi_kelas s 
       JOIN mata_kuliah m ON s.mata_kuliah_id = m.id 
       WHERE s.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (result.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this session' });
    }

    const updateResult = await db.query(
      'UPDATE sesi_kelas SET aktif = FALSE WHERE id = $1 RETURNING id, aktif',
      [id]
    );

    return res.json({
      message: 'Session closed successfully',
      session: updateResult.rows[0],
    });
  } catch (error) {
    console.error('Close session error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get attendance list for a specific session. Only the dosen owner can view this.
 * @param {import('express').Request} req - Request with params { id }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const getSessionAttendance = async (req, res) => {
  const { id } = req.params;

  try {
    const checkResult = await db.query(
      `SELECT m.dosen_id 
       FROM sesi_kelas s 
       JOIN mata_kuliah m ON s.mata_kuliah_id = m.id 
       WHERE s.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (checkResult.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this session' });
    }

    const attendanceResult = await db.query(
      `SELECT a.id, a.waktu_hadir, a.status, u.nim_nip AS nim, u.nama 
       FROM absensi a
       JOIN users u ON a.mahasiswa_id = u.id
       WHERE a.sesi_id = $1
       ORDER BY a.waktu_hadir ASC`,
      [id]
    );

    return res.json({
      message: 'Attendance retrieved successfully',
      attendance: attendanceResult.rows,
    });
  } catch (error) {
    console.error('Get session attendance error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createSession,
  getBarcode,
  closeSession,
  getSessionAttendance,
};
