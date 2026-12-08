const PHONE_REGEX = /^\+?[0-9\s-]{7,15}$/;
const VALID_GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

const validatePersonalDetails = (body) => {
  const errors = [];

  if (body.date_of_birth !== undefined && body.date_of_birth !== null) {
    const dob = new Date(body.date_of_birth);
    if (Number.isNaN(dob.getTime())) {
      errors.push('date_of_birth must be a valid date (YYYY-MM-DD).');
    } else if (dob > new Date()) {
      errors.push('date_of_birth cannot be in the future.');
    }
  }

  if (body.gender !== undefined && body.gender !== null && !VALID_GENDERS.includes(body.gender)) {
    errors.push(`gender must be one of: ${VALID_GENDERS.join(', ')}.`);
  }

  const phoneFields = ['phone_number', 'guardian_phone', 'emergency_contact_phone'];
  for (const field of phoneFields) {
    if (body[field] !== undefined && body[field] !== null && body[field] !== '') {
      if (typeof body[field] !== 'string' || !PHONE_REGEX.test(body[field].trim())) {
        errors.push(`${field} must be a valid phone number (7-15 digits).`);
      }
    }
  }

  return errors;
};

module.exports = {
  validatePersonalDetails,
  VALID_GENDERS,
};
