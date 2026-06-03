const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const { verifyToken, requireRole } = require('../middleware/auth');

// All session routes require 'dosen' role
router.use(verifyToken, requireRole('dosen'));

/**
 * @openapi
 * /sesi:
 *   post:
 *     tags: [Sesi]
 *     security:
 *       - bearerAuth: []
 *     summary: Create a new session for a course
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               mata_kuliah_id: { type: integer }
 *               mulai: { type: string, format: date-time }
 *               selesai: { type: string, format: date-time }
 *     responses:
 *       '201':
 *         description: Session created
 */
router.post('/', sessionController.createSession);

/**
 * @openapi
 * /sesi/{id}/barcode:
 *   get:
 *     tags: [Sesi]
 *     security:
 *       - bearerAuth: []
 *     summary: Get barcode token for a session
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Barcode information
 */
router.get('/:id/barcode', sessionController.getBarcode);

/**
 * @openapi
 * /sesi/{id}/tutup:
 *   patch:
 *     tags: [Sesi]
 *     security:
 *       - bearerAuth: []
 *     summary: Close a session
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Session closed
 */
router.patch('/:id/tutup', sessionController.closeSession);

/**
 * @openapi
 * /sesi/{id}/absensi:
 *   get:
 *     tags: [Sesi]
 *     security:
 *       - bearerAuth: []
 *     summary: Get attendance for a session
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Attendance list
 *       '403':
 *         description: Not owner of this session
 *       '404':
 *         description: Session not found
 */
router.get('/:id/absensi', sessionController.getSessionAttendance);

module.exports = router;
