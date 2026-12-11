const addRequiredStringError = (errors, value, message, trim = false) => {
  if (!value || typeof value !== 'string' || (trim && !value.trim())) {
    errors.push(message);
  }
};

const addSemesterError = (errors, value) => {
  const semester = Number(value);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.push('semester must be an integer between 1 and 8.');
  }
};

const addMarksError = (errors, field, value, maximum) => {
  const marks = Number(value);
  if (Number.isNaN(marks) || marks < 0 || marks > maximum) {
    errors.push(`${field} must be between 0 and ${maximum}.`);
  }
};

module.exports = {
  addRequiredStringError,
  addSemesterError,
  addMarksError,
};
