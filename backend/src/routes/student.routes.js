const express = require('express');
const { supabaseAdmin } = require('../config/supabase');
const studentController = require('../controllers/student.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { validateCreateStudent, validateUpdateStudent } = require('../validators/student.validator');

const router = express.Router();

const provisionStudentAuth = async (req, res, next) => {
  try {
    if (!req.body.profile_id && req.body.email && supabaseAdmin) {
      const defaultPassword = process.env.DEFAULT_USER_PASSWORD || 'Student@123';
      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email: req.body.email,
        password: defaultPassword,
        email_confirm: true,
      });
      if (authErr) return next(authErr);
      const userId = authData.user.id;
      const fullName = [req.body.first_name, req.body.last_name].filter(Boolean).join(' ') || req.body.email;
      const { error: profileErr } = await supabaseAdmin
        .from('profiles')
        .upsert([{ id: userId, email: req.body.email, full_name: fullName, role: 'student', is_active: true }]);
      if (profileErr) return next(profileErr);
      req.body.profile_id = userId;
    }
    next();
  } catch (err) {
    next(err);
  }
};

// Admin-only student registration, listing, updating, and deactivation
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateCreateStudent),
  provisionStudentAuth,
  studentController.registerStudent
);

router.get('/', authenticate, authorizeRoles('admin'), studentController.getAllStudents);

// Admin or owning Student (ownership verified in service via profile_id === req.user.id)
router.get(
  '/:id',
  authenticate,
  authorizeRoles('admin', 'student'),
  studentController.getStudentById
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateUpdateStudent),
  studentController.updateStudent
);

router.delete('/:id', authenticate, authorizeRoles('admin'), studentController.deactivateStudent);

module.exports = router;
