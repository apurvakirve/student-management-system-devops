// Configurable PRN format rule (override via PRN_REGEX in .env)
// Default: 6 to 20 uppercase alphanumeric characters or hyphens (e.g., PRN2026001 or 2026-CS-001)
const DEFAULT_PRN_REGEX = '^[A-Z0-9-]{6,20}$';
const getPrnRegex = () => new RegExp(process.env.PRN_REGEX || DEFAULT_PRN_REGEX);

const VALID_STATUSES = ['active', 'inactive', 'graduated', 'suspended'];
const { addSemesterError, addRequiredStringError } = require('./validation-helpers');

const isValidEmail = (email) => {
  if (typeof email !== 'string') return false;

  const normalizedEmail = email.trim();
  if (!normalizedEmail || /\s/.test(normalizedEmail)) return false;

  const atIndex = normalizedEmail.indexOf('@');
  if (atIndex <= 0 || atIndex !== normalizedEmail.lastIndexOf('@')) return false;

  const domain = normalizedEmail.slice(atIndex + 1);
  const dotIndex = domain.lastIndexOf('.');
  return dotIndex > 0 && dotIndex < domain.length - 1;
};

const validateCreateStudent = (body) => {
  const errors = [];
  const prnRegex = getPrnRegex();

  if (!body.prn || typeof body.prn !== 'string' || !body.prn.trim()) {
    errors.push('PRN is required.');
  } else if (!prnRegex.test(body.prn.trim())) {
    errors.push(`Invalid PRN format. Expected pattern: ${process.env.PRN_REGEX || DEFAULT_PRN_REGEX}`);
  }

  addRequiredStringError(errors, body.first_name, 'first_name is required.', true);
  addRequiredStringError(errors, body.last_name, 'last_name is required.', true);

  if (!isValidEmail(body.email)) {
    errors.push('A valid email is required.');
  }

  addRequiredStringError(errors, body.department, 'department is required.', true);
  addSemesterError(errors, body.semester);

  const admissionYear = Number(body.admission_year);
  if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > 2100) {
    errors.push('admission_year must be a valid 4-digit year between 2000 and 2100.');
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  if (body.password !== undefined && (typeof body.password !== 'string' || body.password.trim().length < 8)) {
    errors.push('password must be at least 8 characters.');
  }

  return errors;
};

const validateUpdateStudent = (body) => {
  const errors = [];

  if (body.prn !== undefined) {
    errors.push('PRN cannot be modified through standard student update.');
  }

  if (body.email !== undefined && !isValidEmail(body.email)) {
    errors.push('email must be a valid email address.');
  }

  if (body.semester !== undefined) {
    addSemesterError(errors, body.semester);
  }

  if (body.admission_year !== undefined) {
    const admissionYear = Number(body.admission_year);
    if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > 2100) {
      errors.push('admission_year must be a valid 4-digit year between 2000 and 2100.');
    }
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  if (body.password !== undefined && (typeof body.password !== 'string' || body.password.trim().length < 8)) {
    errors.push('password must be at least 8 characters.');
  }

  return errors;
};

module.exports = {
  validateCreateStudent,
  validateUpdateStudent,
  VALID_STATUSES,
};
