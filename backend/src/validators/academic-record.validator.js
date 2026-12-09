const validateCreateAcademicRecord = (body) => {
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
    errors.push('academic_year is required.');
  }

  const maxInternal = body.max_internal_marks !== undefined ? Number(body.max_internal_marks) : 40;
  const maxExternal = body.max_external_marks !== undefined ? Number(body.max_external_marks) : 60;
  const internal = body.internal_marks !== undefined ? Number(body.internal_marks) : 0;
  const external = body.external_marks !== undefined ? Number(body.external_marks) : 0;

  if (Number.isNaN(internal) || internal < 0 || internal > maxInternal) {
    errors.push(`internal_marks must be between 0 and ${maxInternal}.`);
  }
  if (Number.isNaN(external) || external < 0 || external > maxExternal) {
    errors.push(`external_marks must be between 0 and ${maxExternal}.`);
  }

  return errors;
};

const validateUpdateAcademicRecord = (body) => {
  const errors = [];

  if (body.internal_marks !== undefined) {
    const internal = Number(body.internal_marks);
    const maxInternal = body.max_internal_marks !== undefined ? Number(body.max_internal_marks) : 40;
    if (Number.isNaN(internal) || internal < 0 || internal > maxInternal) {
      errors.push(`internal_marks must be between 0 and ${maxInternal}.`);
    }
  }

  if (body.external_marks !== undefined) {
    const external = Number(body.external_marks);
    const maxExternal = body.max_external_marks !== undefined ? Number(body.max_external_marks) : 60;
    if (Number.isNaN(external) || external < 0 || external > maxExternal) {
      errors.push(`external_marks must be between 0 and ${maxExternal}.`);
    }
  }

  return errors;
};

module.exports = {
  validateCreateAcademicRecord,
  validateUpdateAcademicRecord,
};
