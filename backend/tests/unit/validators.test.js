const {
  validateCreateStudent,
  validateUpdateStudent,
} = require('../../src/validators/student.validator');
const {
  validateCreateEnrolment,
  validateUpdateEnrolment,
} = require('../../src/validators/enrolment.validator');
const {
  validateCreateAcademicRecord,
  validateUpdateAcademicRecord,
} = require('../../src/validators/academic-record.validator');
const { validatePersonalDetails } = require('../../src/validators/personal-details.validator');

describe('Student Validators', () => {
  const validStudent = {
    prn: 'PRN2026001',
    first_name: 'Aarav',
    last_name: 'Sharma',
    email: 'aarav@college.edu',
    department: 'Computer Science',
    semester: 3,
    admission_year: 2025,
  };

  test('passes for valid student registration payload', () => {
    expect(validateCreateStudent(validStudent)).toEqual([]);
  });

  test('fails when PRN is missing', () => {
    const errors = validateCreateStudent({ ...validStudent, prn: '' });
    expect(errors).toContain('PRN is required.');
  });

  test('fails when PRN format is invalid', () => {
    const errors = validateCreateStudent({ ...validStudent, prn: 'bad prn!' });
    expect(errors.some((e) => e.includes('Invalid PRN format'))).toBe(true);
  });

  test('rejects email addresses with whitespace or multiple at signs', () => {
    expect(validateCreateStudent({ ...validStudent, email: 'aarav @college.edu' })).toContain(
      'A valid email is required.'
    );
    expect(validateUpdateStudent({ email: 'aarav@@college.edu' })).toContain(
      'email must be a valid email address.'
    );
  });

  test('fails when semester is out of range', () => {
    const errors = validateCreateStudent({ ...validStudent, semester: 10 });
    expect(errors).toContain('semester must be an integer between 1 and 8.');
  });

  test('prevents PRN modification during update', () => {
    const errors = validateUpdateStudent({ prn: 'PRN999999' });
    expect(errors).toContain('PRN cannot be modified through standard student update.');
  });
});

describe('Enrolment Validators', () => {
  test('accepts a valid enrolment and rejects an invalid semester update', () => {
    expect(
      validateCreateEnrolment({
        student_id: 'student-1',
        course_id: 'course-1',
        semester: 3,
        academic_year: '2026-2027',
      })
    ).toEqual([]);
    expect(validateUpdateEnrolment({ semester: 9 })).toContain(
      'semester must be an integer between 1 and 8.'
    );
  });
});

describe('Academic Record Validators', () => {
  const validRecord = {
    student_id: 'student-1',
    course_id: 'course-1',
    semester: 3,
    academic_year: '2026-2027',
    internal_marks: 35,
    external_marks: 50,
  };

  test('accepts valid marks and rejects marks above the configured maximum', () => {
    expect(validateCreateAcademicRecord(validRecord)).toEqual([]);
    expect(validateUpdateAcademicRecord({ internal_marks: 41 })).toContain(
      'internal_marks must be between 0 and 40.'
    );
  });
});

describe('Personal Details Validators', () => {
  test('passes for valid personal details', () => {
    const errors = validatePersonalDetails({
      date_of_birth: '2004-05-15',
      gender: 'male',
      phone_number: '+91 9876543210',
    });
    expect(errors).toEqual([]);
  });

  test('fails for invalid phone number', () => {
    const errors = validatePersonalDetails({ phone_number: '123' });
    expect(errors.some((e) => e.includes('phone_number'))).toBe(true);
  });

  test('fails for future date of birth', () => {
    const errors = validatePersonalDetails({ date_of_birth: '2099-01-01' });
    expect(errors).toContain('date_of_birth cannot be in the future.');
  });
});
