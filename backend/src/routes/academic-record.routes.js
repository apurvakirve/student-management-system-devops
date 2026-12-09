const express = require('express');
const academicRecordController = require('../controllers/academic-record.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const {
  validateCreateAcademicRecord,
  validateUpdateAcademicRecord,
} = require('../validators/academic-record.validator');

const router = express.Router();

// Admin or assigned Faculty can create/update marks; Students cannot modify
router.post(
  '/',
  authenticate,
  authorizeRoles('admin', 'faculty'),
  validateBody(validateCreateAcademicRecord),
  academicRecordController.createRecord
);

router.get(
  '/',
  authenticate,
  authorizeRoles('admin', 'faculty', 'student'),
  academicRecordController.getRecords
);

router.get(
  '/student/:id',
  authenticate,
  authorizeRoles('admin', 'student'),
  academicRecordController.getStudentRecords
);

router.get(
  '/:id',
  authenticate,
  authorizeRoles('admin', 'faculty', 'student'),
  academicRecordController.getRecordById
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin', 'faculty'),
  validateBody(validateUpdateAcademicRecord),
  academicRecordController.updateRecord
);

module.exports = router;
