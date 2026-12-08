const VALID_ENROLMENT_STATUSES = ['enrolled', 'completed', 'dropped', 'cancelled'];

const validateCreateEnrolment = (body) => {
  const errors = [];

  if (!body.student_id || typeof body.student_id !== 'string') {
    errors.push('student_id is required.');
  }
  if (!body.course_id || typeof body.course_id !== 'string') {
    errors.push('course_id is required.');
  }

  const semester = Number(body.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.push('semester must be an integer between 1 and 8.');
  }

  if (!body.academic_year || typeof body.academic_year !== 'string' || !body.academic_year.trim()) {
    errors.push('academic_year is required (e.g., "2026-2027").');
  }

  if (body.status !== undefined && !VALID_ENROLMENT_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_ENROLMENT_STATUSES.join(', ')}.`);
  }

  return errors;
};

const validateUpdateEnrolment = (body) => {
  const errors = [];

  if (body.semester !== undefined) {
    const semester = Number(body.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      errors.push('semester must be an integer between 1 and 8.');
    }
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
