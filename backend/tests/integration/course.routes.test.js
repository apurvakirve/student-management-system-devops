const request = require('supertest');

jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'admin';
    const userId = req.headers['x-test-user-id'] || 'admin-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

jest.mock('../../src/services/course.service');
jest.mock('../../src/services/faculty-course.service');

const courseService = require('../../src/services/course.service');
const facultyCourseService = require('../../src/services/faculty-course.service');
const app = require('../../src/server');

describe('Course Management & Faculty Assignment APIs', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/courses - Admin creates a course (201)', async () => {
    courseService.createCourse.mockResolvedValue({
      id: 'course-uuid-1',
      course_code: 'CS101',
      course_name: 'Data Structures',
      department: 'CS',
      semester: 3,
      credits: 4,
      status: 'active',
    });

    const res = await request(app)
      .post('/api/courses')
      .set('x-test-role', 'admin')
      .send({
        course_code: 'CS101',
        course_name: 'Data Structures',
        department: 'CS',
        semester: 3,
        credits: 4,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.course_code).toBe('CS101');
  });

  test('POST /api/courses - Rejects non-admin (403)', async () => {
    const res = await request(app)
      .post('/api/courses')
      .set('x-test-role', 'faculty')
      .send({
        course_code: 'CS101',
        course_name: 'Data Structures',
        department: 'CS',
        semester: 3,
        credits: 4,
      });

    expect(res.statusCode).toBe(403);
  });

  test('GET /api/courses - Faculty sees assigned courses', async () => {
    courseService.listCourses.mockResolvedValue([
      { id: 'course-uuid-1', course_code: 'CS101' },
    ]);

    const res = await request(app)
      .get('/api/courses')
      .set('x-test-role', 'faculty')
      .set('x-test-user-id', 'faculty-uuid-1');

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  test('GET /api/courses - Student sees available courses', async () => {
    courseService.listCourses.mockResolvedValue([
      { id: 'course-uuid-1', course_code: 'CS101', status: 'active' },
    ]);

    const res = await request(app)
      .get('/api/courses')
      .set('x-test-role', 'student');

    expect(res.statusCode).toBe(200);
    expect(res.body.data[0].status).toBe('active');
  });

  test('POST /api/faculty-courses - Admin assigns faculty to course (201)', async () => {
    facultyCourseService.assignFacultyToCourse.mockResolvedValue({
      id: 'assign-uuid-1',
      faculty_id: 'faculty-uuid-1',
      course_id: 'course-uuid-1',
    });

    const res = await request(app)
      .post('/api/faculty-courses')
      .set('x-test-role', 'admin')
      .send({ faculty_id: 'faculty-uuid-1', course_id: 'course-uuid-1' });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.faculty_id).toBe('faculty-uuid-1');
  });
});
