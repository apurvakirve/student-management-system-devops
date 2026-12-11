const VALID_ENROLMENT_STATUSES = ['enrolled', 'completed', 'dropped', 'cancelled'];
const {
  addRequiredStringError,
  addSemesterError,
} = require('./validation-helpers');

const validateCreateEnrolment = (body) => {
  const errors = [];

  addRequiredStringError(errors, body.student_id, 'student_id is required.');
  addRequiredStringError(errors, body.course_id, 'course_id is required.');
  addSemesterError(errors, body.semester);
  addRequiredStringError(
    errors,
    body.academic_year,
    'academic_year is required (e.g., "2026-2027").',
    true
  );

  if (body.status !== undefined && !VALID_ENROLMENT_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_ENROLMENT_STATUSES.join(', ')}.`);
  }

  return errors;
};

const validateUpdateEnrolment = (body) => {
  const errors = [];

  if (body.semester !== undefined) {
    addSemesterError(errors, body.semester);
  }

  if (body.status !== undefined && !VALID_ENROLMENT_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_ENROLMENT_STATUSES.join(', ')}.`);
  }

  return errors;
};

module.exports = {
  validateCreateEnrolment,
  validateUpdateEnrolment,
  VALID_ENROLMENT_STATUSES,
};
