const request = require('supertest');

jest.mock('../../src/services/auth.service');
jest.mock('../../src/config/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
      getSession: jest.fn().mockResolvedValue({ error: null }),
    },
    from: jest.fn(),
  },
  verifySupabaseConnection: jest.fn().mockResolvedValue(true),
}));

const authService = require('../../src/services/auth.service');
const { supabase } = require('../../src/config/supabase');
const app = require('../../src/server');

describe('Authentication & RBAC API (/api/auth)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/auth/login - Valid login returns token and user (200)', async () => {
    authService.loginUser.mockResolvedValue({
      accessToken: 'mock-jwt-token',
      user: { id: 'user-1', email: 'admin@college.edu', role: 'admin', is_active: true },
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@college.edu', password: 'password123' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBe('mock-jwt-token');
  });

  test('GET /api/auth/me - Rejects missing token (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/auth/me - Rejects invalid token (401)', async () => {
    supabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid token' },
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token');

    expect(res.statusCode).toBe(401);
  });

  test('GET /api/auth/admin-only - Rejects unauthorized role (403)', async () => {
    supabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'student-1' } },
      error: null,
    });
    supabase.from.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: jest.fn().mockResolvedValue({
            data: { id: 'student-1', email: 's@college.edu', role: 'student', is_active: true },
            error: null,
          }),
        }),
      }),
    });

    const res = await request(app)
      .get('/api/auth/admin-only')
      .set('Authorization', 'Bearer valid-student-token');

    expect(res.statusCode).toBe(403);
  });
});
