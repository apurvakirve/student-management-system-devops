const request = require('supertest');

jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'faculty';
    const userId = req.headers['x-test-user-id'] || 'faculty-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

jest.mock('../../src/services/academic-record.service');
const academicRecordService = require('../../src/services/academic-record.service');
const app = require('../../src/server');

describe('Academic Records API (/api/academic-records)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/academic-records - Faculty enters marks (201)', async () => {
    academicRecordService.createAcademicRecord.mockResolvedValue({
      id: 'rec-uuid-1',
      internal_marks: 35,
      external_marks: 50,
      total_marks: 85,
      grade: 'A',
    });

    const res = await request(app)
      .post('/api/academic-records')
      .set('x-test-role', 'faculty')
      .send({
        student_id: 'student-uuid-1',
        course_id: 'course-uuid-1',
        semester: 3,
        academic_year: '2026-2027',
        internal_marks: 35,
        external_marks: 50,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.total_marks).toBe(85);
    expect(res.body.data.grade).toBe('A');
  });

  test('POST /api/academic-records - Students cannot modify academic records (403)', async () => {
    const res = await request(app)
      .post('/api/academic-records')
      .set('x-test-role', 'student')
      .send({
        student_id: 'student-uuid-1',
        course_id: 'course-uuid-1',
        semester: 3,
        academic_year: '2026-2027',
        internal_marks: 40,
      });

    expect(res.statusCode).toBe(403);
  });

  test('POST /api/academic-records - Rejects marks exceeding max (400)', async () => {
    const res = await request(app)
      .post('/api/academic-records')
      .set('x-test-role', 'faculty')
      .send({
        student_id: 'student-uuid-1',
        course_id: 'course-uuid-1',
        semester: 3,
        academic_year: '2026-2027',
        internal_marks: 50,
      });

    expect(res.statusCode).toBe(400);
  });

  test('GET /api/academic-records/student/:id - Student views own academic history', async () => {
    academicRecordService.getAcademicRecordsByStudent.mockResolvedValue([
      { id: 'rec-uuid-1', semester: 3, total_marks: 85, grade: 'A' },
    ]);

    const res = await request(app)
      .get('/api/academic-records/student/student-uuid-1')
      .set('x-test-role', 'student');

    expect(res.statusCode).toBe(200);
    expect(res.body.data[0].grade).toBe('A');
  });
});
