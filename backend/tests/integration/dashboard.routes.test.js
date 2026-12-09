const request = require('supertest');

jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'admin';
    const userId = req.headers['x-test-user-id'] || 'user-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

jest.mock('../../src/services/dashboard.service');
const dashboardService = require('../../src/services/dashboard.service');
const app = require('../../src/server');

describe('Dashboard APIs (/api/dashboard)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/dashboard/admin - Admin receives admin dashboard (200)', async () => {
    dashboardService.getAdminDashboard.mockResolvedValue({
      totals: { students: 10, faculty: 3, courses: 5, enrolments: 20 },
    });

    const res = await request(app)
      .get('/api/dashboard/admin')
      .set('x-test-role', 'admin');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.totals.students).toBe(10);
  });

  test('GET /api/dashboard/admin - Rejects non-admin (403)', async () => {
    const res = await request(app)
      .get('/api/dashboard/admin')
      .set('x-test-role', 'student');

    expect(res.statusCode).toBe(403);
  });

  test('GET /api/dashboard/faculty - Faculty receives faculty dashboard (200)', async () => {
    dashboardService.getFacultyDashboard.mockResolvedValue({
      assignedCourseCount: 2,
      assignedStudentCount: 15,
    });

    const res = await request(app)
      .get('/api/dashboard/faculty')
      .set('x-test-role', 'faculty');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.assignedCourseCount).toBe(2);
  });

  test('GET /api/dashboard/student - Student receives student dashboard (200)', async () => {
    dashboardService.getStudentDashboard.mockResolvedValue({
      enrolledCourseCount: 4,
      academicResults: [],
    });

    const res = await request(app)
      .get('/api/dashboard/student')
      .set('x-test-role', 'student');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.enrolledCourseCount).toBe(4);
  });
});
