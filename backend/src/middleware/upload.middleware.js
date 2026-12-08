const multer = require('multer');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

const storage = multer.memoryStorage();

const createUploadMiddleware = (allowedMimeTypes, fieldName) => {
  const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        const err = new Error(
          `Invalid file type (${file.mimetype}). Allowed types: ${allowedMimeTypes.join(', ')}`
        );
        err.statusCode = 400;
        return cb(err);
      }
      cb(null, true);
    },
  });

  return upload.single(fieldName);
};

const uploadProfilePicture = createUploadMiddleware(ALLOWED_IMAGE_TYPES, 'file');
const uploadStudentDocument = createUploadMiddleware(ALLOWED_DOCUMENT_TYPES, 'file');

module.exports = {
  uploadProfilePicture,
  uploadStudentDocument,
  MAX_FILE_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_DOCUMENT_TYPES,
};
