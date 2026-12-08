// Configurable PRN format rule (override via PRN_REGEX in .env)
// Default: 6 to 20 uppercase alphanumeric characters or hyphens (e.g., PRN2026001 or 2026-CS-001)
const DEFAULT_PRN_REGEX = '^[A-Z0-9-]{6,20}$';
const getPrnRegex = () => new RegExp(process.env.PRN_REGEX || DEFAULT_PRN_REGEX);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = ['active', 'inactive', 'graduated', 'suspended'];

const validateCreateStudent = (body) => {
  const errors = [];
  const prnRegex = getPrnRegex();

  if (!body.prn || typeof body.prn !== 'string' || !body.prn.trim()) {
    errors.push('PRN is required.');
  } else if (!prnRegex.test(body.prn.trim())) {
    errors.push(`Invalid PRN format. Expected pattern: ${process.env.PRN_REGEX || DEFAULT_PRN_REGEX}`);
  }

  if (!body.first_name || typeof body.first_name !== 'string' || !body.first_name.trim()) {
    errors.push('first_name is required.');
  }

  if (!body.last_name || typeof body.last_name !== 'string' || !body.last_name.trim()) {
    errors.push('last_name is required.');
  }

  if (!body.email || typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('A valid email is required.');
  }

  if (!body.department || typeof body.department !== 'string' || !body.department.trim()) {
    errors.push('department is required.');
  }

  const semester = Number(body.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.push('semester must be an integer between 1 and 8.');
  }

  const admissionYear = Number(body.admission_year);
  if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > 2100) {
    errors.push('admission_year must be a valid 4-digit year between 2000 and 2100.');
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}.`);
  }

  return errors;
};

const validateUpdateStudent = (body) => {
  const errors = [];

  if (body.prn !== undefined) {
    errors.push('PRN cannot be modified through standard student update.');
  }

  if (body.email !== undefined && (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim()))) {
    errors.push('email must be a valid email address.');
  }

  if (body.semester !== undefined) {
    const semester = Number(body.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      errors.push('semester must be an integer between 1 and 8.');
    }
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

  return errors;
};

module.exports = {
  validateCreateStudent,
  validateUpdateStudent,
  VALID_STATUSES,
};
