const request = require('supertest');

// Mock auth middleware to inject controlled test user roles
jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'admin';
    const userId = req.headers['x-test-user-id'] || 'admin-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

// Mock student service to avoid touching production Supabase DB
jest.mock('../../src/services/student.service');
const studentService = require('../../src/services/student.service');
const app = require('../../src/server');

describe('Student Registration API (/api/students)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/students - Admin registers a student successfully (201)', async () => {
    const mockStudent = {
      id: 'student-uuid-1',
      prn: 'PRN2026001',
      first_name: 'Aarav',
      last_name: 'Sharma',
      email: 'aarav@college.edu',
      department: 'CS',
      semester: 3,
      admission_year: 2025,
      status: 'active',
    };
    studentService.createStudent.mockResolvedValue(mockStudent);

    const res = await request(app)
      .post('/api/students')
      .set('x-test-role', 'admin')
      .send({
        prn: 'PRN2026001',
        first_name: 'Aarav',
        last_name: 'Sharma',
        email: 'aarav@college.edu',
        department: 'CS',
        semester: 3,
        admission_year: 2025,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.prn).toBe('PRN2026001');
  });

  test('POST /api/students - Returns 409 on duplicate PRN', async () => {
    const dupErr = new Error("Student with PRN 'PRN2026001' already exists.");
    dupErr.statusCode = 409;
    studentService.createStudent.mockRejectedValue(dupErr);

    const res = await request(app)
      .post('/api/students')
      .set('x-test-role', 'admin')
      .send({
        prn: 'PRN2026001',
        first_name: 'Aarav',
        last_name: 'Sharma',
        email: 'aarav@college.edu',
        department: 'CS',
        semester: 3,
        admission_year: 2025,
      });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/students - Rejects non-admin role (403)', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('x-test-role', 'student')
      .send({ prn: 'PRN2026001' });

    expect(res.statusCode).toBe(403);
  });

  test('GET /api/students - Returns paginated list for Admin', async () => {
    studentService.listStudents.mockResolvedValue({
      students: [{ id: 'student-uuid-1', prn: 'PRN2026001' }],
      meta: { page: 1, limit: 10, totalRecords: 1, totalPages: 1 },
    });

    const res = await request(app)
      .get('/api/students?page=1&limit=10')
      .set('x-test-role', 'admin');

    expect(res.statusCode).toBe(200);
    expect(res.body.meta.totalRecords).toBe(1);
  });

  test('PUT /api/students/:id - Prevents PRN modification (400)', async () => {
    const res = await request(app)
      .put('/api/students/student-uuid-1')
      .set('x-test-role', 'admin')
      .send({ prn: 'PRN999999' });

    expect(res.statusCode).toBe(400);
  });

  test('DELETE /api/students/:id - Soft deactivates student (200)', async () => {
    studentService.deactivateStudent.mockResolvedValue({
      id: 'student-uuid-1',
      status: 'inactive',
    });

    const res = await request(app)
      .delete('/api/students/student-uuid-1')
      .set('x-test-role', 'admin');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe('inactive');
  });
});
