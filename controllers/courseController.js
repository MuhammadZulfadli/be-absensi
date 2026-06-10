const db = require('../db');

/**
 * Retrieve courses for the authenticated dosen.
 * @param {import('express').Request} req - Request (authenticated user available as `req.user`).
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const getCourses = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
         m.id, m.kode, m.nama, m.sks, m.created_at,
         CASE 
           WHEN COUNT(s.id) = 0 THEN 'belum_ada_sesi'
           WHEN bool_or(s.aktif = true) THEN 'aktif'
           ELSE 'selesai'
         END as sesi_status,
         MAX(s.mulai) as sesi_terakhir_at
       FROM mata_kuliah m
       LEFT JOIN sesi_kelas s ON m.id = s.mata_kuliah_id
       WHERE m.dosen_id = $1
       GROUP BY m.id
       ORDER BY m.created_at DESC`,
      [req.user.id]
    );
    return res.json(result.rows);
  } catch (error) {
    console.error('Get courses error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Create a new course for the authenticated dosen.
 * @param {import('express').Request} req - Request with body { kode, nama, sks }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const createCourse = async (req, res) => {
  const { kode, nama, sks } = req.body;

  if (!kode || !nama || !sks) {
    return res.status(400).json({ message: 'Kode, nama, and sks are required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO mata_kuliah (kode, nama, dosen_id, sks) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, kode, nama, dosen_id, sks, created_at`,
      [kode, nama, req.user.id, sks]
    );

    return res.status(201).json({
      message: 'Course created successfully',
      course: result.rows[0],
    });
  } catch (error) {
    console.error('Create course error:', error);
    if (error.code === '23505') { // unique violation
      return res.status(400).json({ message: 'Course code already exists' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Update a course owned by the authenticated dosen.
 * @param {import('express').Request} req - Request with params { id } and body { kode, nama, sks }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const updateCourse = async (req, res) => {
  const { id } = req.params;
  const { kode, nama, sks } = req.body;

  if (!kode || !nama || !sks) {
    return res.status(400).json({ message: 'Kode, nama, and sks are required' });
  }

  try {
    // Verify course exists and belongs to this dosen
    const checkResult = await db.query(
      'SELECT dosen_id FROM mata_kuliah WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (checkResult.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this course' });
    }

    const result = await db.query(
      `UPDATE mata_kuliah 
       SET kode = $1, nama = $2, sks = $3 
       WHERE id = $4 
       RETURNING id, kode, nama, dosen_id, sks, created_at`,
      [kode, nama, sks, id]
    );

    return res.json({
      message: 'Course updated successfully',
      course: result.rows[0],
    });
  } catch (error) {
    console.error('Update course error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Course code already exists' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Delete a course owned by the authenticated dosen.
 * @param {import('express').Request} req - Request with params { id }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const deleteCourse = async (req, res) => {
  const { id } = req.params;

  try {
    // Verify course exists and belongs to this dosen
    const checkResult = await db.query(
      'SELECT dosen_id FROM mata_kuliah WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (checkResult.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this course' });
    }

    await db.query('DELETE FROM mata_kuliah WHERE id = $1', [id]);

    return res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Delete course error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get recap of attendance for all sessions of a course. Only the dosen owner can view this.
 * @param {import('express').Request} req - Request with params { id }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const getCourseRecap = async (req, res) => {
  const { id } = req.params;

  try {
    const checkResult = await db.query(
      'SELECT dosen_id FROM mata_kuliah WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (checkResult.rows[0].dosen_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied: you do not own this course' });
    }

    const recapResult = await db.query(
      `SELECT s.id AS sesi_id, s.mulai, s.selesai, s.aktif, 
              COUNT(a.id) AS jumlah_hadir
       FROM sesi_kelas s
       LEFT JOIN absensi a ON s.id = a.sesi_id
       WHERE s.mata_kuliah_id = $1
       GROUP BY s.id, s.mulai, s.selesai, s.aktif
       ORDER BY s.mulai DESC`,
      [id]
    );

    return res.json({
      message: 'Course recap retrieved successfully',
      recap: recapResult.rows,
    });
  } catch (error) {
    console.error('Get course recap error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseRecap,
};
