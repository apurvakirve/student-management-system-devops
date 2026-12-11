const {
  addRequiredStringError,
  addSemesterError,
  addMarksError,
} = require('./validation-helpers');

const validateCreateAcademicRecord = (body) => {
  const errors = [];

  addRequiredStringError(errors, body.student_id, 'student_id is required.');
  addRequiredStringError(errors, body.course_id, 'course_id is required.');
  addSemesterError(errors, body.semester);
  addRequiredStringError(errors, body.academic_year, 'academic_year is required.', true);

  const maxInternal = body.max_internal_marks !== undefined ? Number(body.max_internal_marks) : 40;
  const maxExternal = body.max_external_marks !== undefined ? Number(body.max_external_marks) : 60;
  const internal = body.internal_marks !== undefined ? Number(body.internal_marks) : 0;
  const external = body.external_marks !== undefined ? Number(body.external_marks) : 0;

  addMarksError(errors, 'internal_marks', internal, maxInternal);
  addMarksError(errors, 'external_marks', external, maxExternal);

  return errors;
};

const validateUpdateAcademicRecord = (body) => {
  const errors = [];

  if (body.internal_marks !== undefined) {
    const internal = Number(body.internal_marks);
    const maxInternal = body.max_internal_marks !== undefined ? Number(body.max_internal_marks) : 40;
    addMarksError(errors, 'internal_marks', internal, maxInternal);
  }

  if (body.external_marks !== undefined) {
    const external = Number(body.external_marks);
    const maxExternal = body.max_external_marks !== undefined ? Number(body.max_external_marks) : 60;
    addMarksError(errors, 'external_marks', external, maxExternal);
  }

  return errors;
};

module.exports = {
  validateCreateAcademicRecord,
  validateUpdateAcademicRecord,
};
