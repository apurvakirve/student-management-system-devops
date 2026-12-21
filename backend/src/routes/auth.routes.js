const express = require('express');
const { supabase } = require('../config/supabase');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  authorizeRoles,
  verifyStudentOwnership,
  verifyFacultyCourseAssignment,
} = require('../middleware/role.middleware');

const router = express.Router();

// Public authentication endpoints
router.post('/login', authController.login);
router.post('/reset-password', authController.resetPassword);

// Authenticated endpoints
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.get('/profile', authenticate, authController.getProfile);
router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const newPassword = req.body.newPassword || req.body.new_password || req.body.password;
    if (!newPassword || newPassword.length < 6) {
      const err = new Error('New password must be at least 6 characters.');
      err.statusCode = 400;
      return next(err);
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return next(error);
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// Admin-only account activation/deactivation
router.patch(
  '/users/:userId/status',
  authenticate,
  authorizeRoles('admin'),
  authController.updateAccountStatus
);

// Role-based access verification endpoints
router.get('/admin-only', authenticate, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({ success: true, message: 'Welcome, Admin.' });
});

router.get('/faculty-only', authenticate, authorizeRoles('faculty'), (req, res) => {
  res.status(200).json({ success: true, message: 'Welcome, Faculty.' });
});

router.get('/student-only', authenticate, authorizeRoles('student'), (req, res) => {
  res.status(200).json({ success: true, message: 'Welcome, Student.' });
});

// Ownership & course assignment verification endpoints
router.get(
  '/students/:studentId/private',
  authenticate,
  verifyStudentOwnership('studentId'),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: `Access granted to student record ${req.params.studentId}.`,
    });
  }
);

router.get(
  '/courses/:courseId/faculty-access',
  authenticate,
  verifyFacultyCourseAssignment('courseId'),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: `Faculty access granted for course ${req.params.courseId}.`,
    });
  }
);

module.exports = router;
