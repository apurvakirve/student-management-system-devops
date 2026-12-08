const express = require('express');
const personalDetailsController = require('../controllers/personal-details.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { validatePersonalDetails } = require('../validators/personal-details.validator');
const { uploadProfilePicture, uploadStudentDocument } = require('../middleware/upload.middleware');

const router = express.Router({ mergeParams: true });

// Admin or owning Student (ownership verified in service via profile_id === req.user.id)
router.get(
  '/personal-details',
  authenticate,
  authorizeRoles('admin', 'student'),
  personalDetailsController.getPersonalDetails
);

router.put(
  '/personal-details',
  authenticate,
  authorizeRoles('admin', 'student'),
  validateBody(validatePersonalDetails),
  personalDetailsController.upsertPersonalDetails
);

router.post(
  '/profile-picture',
  authenticate,
  authorizeRoles('admin', 'student'),
  uploadProfilePicture,
  personalDetailsController.uploadProfilePicture
);

router.post(
  '/documents',
  authenticate,
  authorizeRoles('admin', 'student'),
  uploadStudentDocument,
  personalDetailsController.uploadDocument
);

router.get(
  '/documents',
  authenticate,
  authorizeRoles('admin', 'student'),
  personalDetailsController.listDocuments
);

router.delete(
  '/documents/:documentId',
  authenticate,
  authorizeRoles('admin', 'student'),
  personalDetailsController.deleteDocument
);

module.exports = router;
