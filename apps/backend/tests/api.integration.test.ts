import { describe, expect, it, beforeAll } from 'vitest';
import request from 'supertest';

// Ensure test env vars exist before importing app
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'mysql://locallink:locallink_dev_pass@localhost:3306/locallink_test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_minimum_32_characters_long';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_minimum_32_characters_long';

import { createApp } from '../src/app.js';

describe('API Security, RBAC & Public Endpoints', () => {
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    app = createApp();
  });

  it('GET /api/v1/locations returns Maharashtra cities including Dombivli, Kalyan, Thane', async () => {
    const res = await request(app).get('/api/v1/locations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const cities = res.body.data.map((l: { city: string }) => l.city);
    expect(cities).toContain('Dombivli');
    expect(cities).toContain('Kalyan');
    expect(cities).toContain('Thane');
  });

  it('GET /api/v1/openapi.json returns OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/v1/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toBe('LocalLink Marketplace API');
  });

  it('rejects unauthenticated access to protected customer/provider/admin routes with 401', async () => {
    const [bookingsRes, providerRes, adminRes] = await Promise.all([
      request(app).get('/api/v1/bookings'),
      request(app).get('/api/v1/providers/me/dashboard'),
      request(app).get('/api/v1/admin/dashboard'),
    ]);

    expect(bookingsRes.status).toBe(401);
    expect(providerRes.status).toBe(401);
    expect(adminRes.status).toBe(401);
  });

  it('rejects invalid login payload with 400 validation error', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 JSON on unknown API routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ROUTE_NOT_FOUND');
  });
});
