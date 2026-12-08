const personalDetailsService = require('../services/personal-details.service');
const { sendSuccess } = require('../utils/api-response');

const getPersonalDetails = async (req, res, next) => {
  try {
    const details = await personalDetailsService.getPersonalDetails(req.params.id, req.user);
    return sendSuccess(res, 200, 'Personal details retrieved successfully.', details);
  } catch (err) {
    next(err);
  }
};

const upsertPersonalDetails = async (req, res, next) => {
  try {
    const details = await personalDetailsService.upsertPersonalDetails(
      req.params.id,
      req.body,
      req.user
    );
    return sendSuccess(res, 200, 'Personal details saved successfully.', details);
  } catch (err) {
    next(err);
  }
};

const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error('Profile picture file is required.');
      error.statusCode = 400;
      return next(error);
    }

    const updated = await personalDetailsService.uploadProfilePicture(
      req.params.id,
      req.file,
      req.user
    );
    return sendSuccess(res, 200, 'Profile picture uploaded successfully.', updated);
  } catch (err) {
    next(err);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error('Document file is required.');
      error.statusCode = 400;
      return next(error);
    }

    const documentType = req.body.document_type || 'general';
    const doc = await personalDetailsService.uploadDocument(
      req.params.id,
      req.file,
      documentType,
      req.user
    );
    return sendSuccess(res, 201, 'Document uploaded successfully.', doc);
  } catch (err) {
    next(err);
  }
};

const listDocuments = async (req, res, next) => {
  try {
    const docs = await personalDetailsService.listDocuments(req.params.id, req.user);
    return sendSuccess(res, 200, 'Documents retrieved successfully.', docs);
  } catch (err) {
    next(err);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const deleted = await personalDetailsService.deleteDocument(
      req.params.id,
      req.params.documentId,
      req.user
    );
    return sendSuccess(res, 200, 'Document deleted successfully.', deleted);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPersonalDetails,
  upsertPersonalDetails,
  uploadProfilePicture,
  uploadDocument,
  listDocuments,
  deleteDocument,
};
