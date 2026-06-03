const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { verifyToken, requireRole } = require('../middleware/auth');

// Attendance route requires 'mahasiswa' role
/**
 * @openapi
 * /absensi:
 *   post:
 *     tags: [Absensi]
 *     security:
 *       - bearerAuth: []
 *     summary: Record attendance using barcode token (mahasiswa)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               barcode_token: { type: string }
 *     responses:
 *       '201':
 *         description: Attendance recorded
 */
router.post('/', verifyToken, requireRole('mahasiswa'), attendanceController.recordAttendance);

/**
 * @openapi
 * /absensi/saya:
 *   get:
 *     tags: [Absensi]
 *     security:
 *       - bearerAuth: []
 *     summary: Get attendance history for authenticated mahasiswa
 *     responses:
 *       '200':
 *         description: Attendance history
 *       '401':
 *         description: Unauthorized
 *       '403':
 *         description: Forbidden (not mahasiswa)
 */
router.get('/saya', verifyToken, requireRole('mahasiswa'), attendanceController.getMyAttendance);

module.exports = router;
