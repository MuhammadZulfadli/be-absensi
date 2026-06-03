const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { verifyToken, requireRole } = require('../middleware/auth');

// All course routes require 'dosen' role
router.use(verifyToken, requireRole('dosen'));

/**
 * @openapi
 * /mata-kuliah:
 *   get:
 *     tags: [Mata Kuliah]
 *     security:
 *       - bearerAuth: []
 *     summary: Get courses for authenticated dosen
 *     responses:
 *       '200':
 *         description: List of courses
 */
router.get('/', courseController.getCourses);

/**
 * @openapi
 * /mata-kuliah:
 *   post:
 *     tags: [Mata Kuliah]
 *     security:
 *       - bearerAuth: []
 *     summary: Create a new course
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               kode: { type: string }
 *               nama: { type: string }
 *               sks: { type: integer }
 *     responses:
 *       '201':
 *         description: Course created
 */
router.post('/', courseController.createCourse);

/**
 * @openapi
 * /mata-kuliah/{id}:
 *   put:
 *     tags: [Mata Kuliah]
 *     security:
 *       - bearerAuth: []
 *     summary: Update a course
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               kode: { type: string }
 *               nama: { type: string }
 *               sks: { type: integer }
 *     responses:
 *       '200':
 *         description: Course updated
 */
router.put('/:id', courseController.updateCourse);

/**
 * @openapi
 * /mata-kuliah/{id}:
 *   delete:
 *     tags: [Mata Kuliah]
 *     security:
 *       - bearerAuth: []
 *     summary: Delete a course
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Course deleted
 */
router.delete('/:id', courseController.deleteCourse);

/**
 * @openapi
 * /mata-kuliah/{id}/rekap:
 *   get:
 *     tags: [Mata Kuliah]
 *     security:
 *       - bearerAuth: []
 *     summary: Get attendance recap for all sessions of a course
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Course recap
 *       '403':
 *         description: Not owner of this course
 *       '404':
 *         description: Course not found
 */
router.get('/:id/rekap', courseController.getCourseRecap);

module.exports = router;
