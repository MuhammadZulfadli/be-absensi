const express = require('express');
const router = express.Router();
const authRoutes = require('./auth');
const courseRoutes = require('./course');
const sessionRoutes = require('./session');
const attendanceRoutes = require('./attendance');

router.use('/auth', authRoutes);
router.use('/mata-kuliah', courseRoutes);
router.use('/sesi', sessionRoutes);
router.use('/absensi', attendanceRoutes);

module.exports = router;
