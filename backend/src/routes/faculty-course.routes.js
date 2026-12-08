const express = require('express');
const facultyCourseController = require('../controllers/faculty-course.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { validateAssignFaculty } = require('../validators/course.validator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateAssignFaculty),
  facultyCourseController.assignFaculty
);

router.get(
  '/',
  authenticate,
  authorizeRoles('admin', 'faculty'),
  facultyCourseController.getFacultyCourses
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  facultyCourseController.removeAssignment
);

module.exports = router;
