const express = require('express');
const courseController = require('../controllers/course.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { validateCreateCourse, validateUpdateCourse } = require('../validators/course.validator');

const router = express.Router();

// Admin-only course creation, update, and deactivation
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateCreateCourse),
  courseController.createCourse
);

// All authenticated roles (filtered by role in service)
router.get(
  '/',
  authenticate,
  authorizeRoles('admin', 'faculty', 'student'),
  courseController.getCourses
);

router.get(
  '/:id',
  authenticate,
  authorizeRoles('admin', 'faculty', 'student'),
  courseController.getCourseById
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateUpdateCourse),
  courseController.updateCourse
);

router.delete('/:id', authenticate, authorizeRoles('admin'), courseController.deleteCourse);

module.exports = router;
