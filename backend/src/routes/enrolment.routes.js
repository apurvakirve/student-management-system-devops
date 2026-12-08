const express = require('express');
const enrolmentController = require('../controllers/enrolment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const {
  validateCreateEnrolment,
  validateUpdateEnrolment,
} = require('../validators/enrolment.validator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateCreateEnrolment),
  enrolmentController.enrolStudent
);

router.get(
  '/',
  authenticate,
  authorizeRoles('admin', 'faculty', 'student'),
  enrolmentController.getEnrolments
);

router.get(
  '/student/:id',
  authenticate,
  authorizeRoles('admin', 'student'),
  enrolmentController.getStudentEnrolments
);

router.get(
  '/course/:id',
  authenticate,
  authorizeRoles('admin', 'faculty'),
  enrolmentController.getCourseEnrolments
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateBody(validateUpdateEnrolment),
  enrolmentController.updateEnrolment
);

router.delete('/:id', authenticate, authorizeRoles('admin'), enrolmentController.cancelEnrolment);

module.exports = router;
