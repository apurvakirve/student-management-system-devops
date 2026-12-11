const VALID_COURSE_STATUSES = ['active', 'inactive'];
const { addSemesterError, addRequiredStringError } = require('./validation-helpers');

const validateCreateCourse = (body) => {
  const errors = [];

  addRequiredStringError(errors, body.course_code, 'course_code is required.', true);
  addRequiredStringError(errors, body.course_name, 'course_name is required.', true);
  addRequiredStringError(errors, body.department, 'department is required.', true);
  addSemesterError(errors, body.semester);

  const credits = Number(body.credits);
  if (!Number.isInteger(credits) || credits < 1 || credits > 10) {
    errors.push('credits must be an integer between 1 and 10.');
  }

  if (body.status !== undefined && !VALID_COURSE_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_COURSE_STATUSES.join(', ')}.`);
  }

  return errors;
};

const validateUpdateCourse = (body) => {
  const errors = [];

  if (body.semester !== undefined) {
    addSemesterError(errors, body.semester);
  }

  if (body.credits !== undefined) {
    const credits = Number(body.credits);
    if (!Number.isInteger(credits) || credits < 1 || credits > 10) {
      errors.push('credits must be an integer between 1 and 10.');
    }
  }

  if (body.status !== undefined && !VALID_COURSE_STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${VALID_COURSE_STATUSES.join(', ')}.`);
  }

  return errors;
};

const validateAssignFaculty = (body) => {
  const errors = [];
  if (!body.faculty_id || typeof body.faculty_id !== 'string') {
    errors.push('faculty_id is required.');
  }
  if (!body.course_id || typeof body.course_id !== 'string') {
    errors.push('course_id is required.');
  }
  return errors;
};

module.exports = {
  validateCreateCourse,
  validateUpdateCourse,
  validateAssignFaculty,
  VALID_COURSE_STATUSES,
};
