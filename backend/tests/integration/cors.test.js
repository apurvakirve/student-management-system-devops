const request = require('supertest');

const originalCorsOrigins = process.env.CORS_ORIGINS;
process.env.CORS_ORIGINS = 'https://trusted.example';

const app = require('../../src/server');

if (originalCorsOrigins === undefined) {
  delete process.env.CORS_ORIGINS;
} else {
  process.env.CORS_ORIGINS = originalCorsOrigins;
}

describe('CORS configuration', () => {
  test('allows requests from configured origins', async () => {
    const response = await request(app)
      .get('/health')
      .set('Origin', 'https://trusted.example');

    expect(response.headers['access-control-allow-origin']).toBe('https://trusted.example');
  });

  test('does not allow requests from unconfigured origins', async () => {
    const response = await request(app)
      .get('/health')
      .set('Origin', 'https://untrusted.example');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
