const express = require('express');
const studentController = require('../controllers/student.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { validateCreateStudent, validateUpdateStudent } = require('../validators/student.validator');

const router = express.Router();

// Admin-only student registration, listing, updating, and deactivation
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateCreateStudent),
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
