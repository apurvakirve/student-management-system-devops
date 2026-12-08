const request = require('supertest');

jest.mock('../../src/middleware/auth.middleware', () => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'admin';
    const userId = req.headers['x-test-user-id'] || 'admin-uuid-1';
    req.user = { id: userId, role, is_active: true };
    next();
  },
}));

jest.mock('../../src/services/personal-details.service');
const personalDetailsService = require('../../src/services/personal-details.service');
const app = require('../../src/server');

describe('Personal Details & Documents API (/api/students/:id/...)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('PUT /api/students/:id/personal-details - Saves personal details (200)', async () => {
    personalDetailsService.upsertPersonalDetails.mockResolvedValue({
      student_id: 'student-uuid-1',
      phone_number: '9876543210',
    });

    const res = await request(app)
      .put('/api/students/student-uuid-1/personal-details')
      .set('x-test-role', 'admin')
      .send({ phone_number: '9876543210', gender: 'male' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.phone_number).toBe('9876543210');
  });

  test('POST /api/students/:id/profile-picture - Rejects invalid file type (400)', async () => {
    const res = await request(app)
      .post('/api/students/student-uuid-1/profile-picture')
      .set('x-test-role', 'admin')
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });

    expect(res.statusCode).toBe(400);
  });

  test('POST /api/students/:id/documents - Uploads valid PDF document (201)', async () => {
    personalDetailsService.uploadDocument.mockResolvedValue({
      id: 'doc-uuid-1',
      file_name: 'id_card.pdf',
    });

    const res = await request(app)
      .post('/api/students/student-uuid-1/documents')
      .set('x-test-role', 'admin')
      .field('document_type', 'id_card')
      .attach('file', Buffer.from('%PDF-1.4 mock'), {
        filename: 'id_card.pdf',
        contentType: 'application/pdf',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.file_name).toBe('id_card.pdf');
  });
});
