const request = require('supertest');

jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'admin';
    const userId = req.headers['x-test-user-id'] || 'admin-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

jest.mock('../../src/services/enrolment.service');
const enrolmentService = require('../../src/services/enrolment.service');
const app = require('../../src/server');

describe('Course Enrolment API (/api/enrolments)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/enrolments - Admin enrols student (201)', async () => {
    enrolmentService.createEnrolment.mockResolvedValue({
      id: 'enrol-uuid-1',
      student_id: 'student-uuid-1',
      course_id: 'course-uuid-1',
      semester: 3,
      academic_year: '2026-2027',
      status: 'enrolled',
    });

    const res = await request(app)
      .post('/api/enrolments')
      .set('x-test-role', 'admin')
      .send({
        student_id: 'student-uuid-1',
        course_id: 'course-uuid-1',
        semester: 3,
        academic_year: '2026-2027',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('enrolled');
  });

  test('POST /api/enrolments - Blocks duplicate enrolment (409)', async () => {
    const dupErr = new Error('Student is already enrolled in this course.');
    dupErr.statusCode = 409;
    enrolmentService.createEnrolment.mockRejectedValue(dupErr);

    const res = await request(app)
      .post('/api/enrolments')
      .set('x-test-role', 'admin')
      .send({
        student_id: 'student-uuid-1',
        course_id: 'course-uuid-1',
        semester: 3,
        academic_year: '2026-2027',
      });

    expect(res.statusCode).toBe(409);
  });

  test('GET /api/enrolments/course/:id - Faculty views assigned course enrolments', async () => {
    enrolmentService.getEnrolmentsByCourse.mockResolvedValue([
      { id: 'enrol-uuid-1', student_id: 'student-uuid-1' },
    ]);

    const res = await request(app)
      .get('/api/enrolments/course/course-uuid-1')
      .set('x-test-role', 'faculty');

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  test('GET /api/enrolments/student/:id - Student views own enrolments', async () => {
    enrolmentService.getEnrolmentsByStudent.mockResolvedValue([
      { id: 'enrol-uuid-1', course_id: 'course-uuid-1' },
    ]);

    const res = await request(app)
      .get('/api/enrolments/student/student-uuid-1')
      .set('x-test-role', 'student');

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  test('DELETE /api/enrolments/:id - Admin cancels enrolment (200)', async () => {
    enrolmentService.cancelEnrolment.mockResolvedValue({
      id: 'enrol-uuid-1',
      status: 'cancelled',
    });

    const res = await request(app)
      .delete('/api/enrolments/enrol-uuid-1')
      .set('x-test-role', 'admin');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
  });
});
