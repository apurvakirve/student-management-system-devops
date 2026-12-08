const VALID_COURSE_STATUSES = ['active', 'inactive'];

const validateCreateCourse = (body) => {
  const errors = [];

  if (!body.course_code || typeof body.course_code !== 'string' || !body.course_code.trim()) {
    errors.push('course_code is required.');
  }
  if (!body.course_name || typeof body.course_name !== 'string' || !body.course_name.trim()) {
    errors.push('course_name is required.');
  }
  if (!body.department || typeof body.department !== 'string' || !body.department.trim()) {
    errors.push('department is required.');
  }

  const semester = Number(body.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.push('semester must be an integer between 1 and 8.');
  }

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
    const semester = Number(body.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      errors.push('semester must be an integer between 1 and 8.');
    }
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
