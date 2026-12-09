const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/admin', authenticate, authorizeRoles('admin'), dashboardController.getAdminDashboard);
router.get('/faculty', authenticate, authorizeRoles('faculty'), dashboardController.getFacultyDashboard);
router.get('/student', authenticate, authorizeRoles('student'), dashboardController.getStudentDashboard);

module.exports = router;
