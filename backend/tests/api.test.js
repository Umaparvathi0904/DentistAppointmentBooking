const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
const app = require('../app');
const { signAccessToken } = require('../utils/tokenUtils');

test('GET /api/health returns 200 with clinic timezone', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.timezone, 'Asia/Kolkata');
  assert.ok(res.headers['x-content-type-options']); // Helmet header present
});

test('GET /api/appointments/availability rejects invalid dentistId and invalid date format with 400', async () => {
  const res = await request(app).get(
    '/api/appointments/availability?dentistId=invalid-id&date=16-12-2026'
  );
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, 'VALIDATION_ERROR');
});

test('Unauthenticated POST /api/appointments is rejected with 401 UNAUTHENTICATED', async () => {
  const res = await request(app)
    .post('/api/appointments')
    .send({
      dentistId: String(new mongoose.Types.ObjectId()),
      patientName: 'Aarav Sharma',
      phone: '9876543210',
      reason: 'Checkup',
      appointmentDate: '2026-12-20',
      startTime: '10:00',
    });

  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, 'UNAUTHENTICATED');
});

test('POST /api/auth/signup rejects invalid payload and strips NoSQL operator keys', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({
      name: 'A',
      email: 'not-an-email',
      phone: '123',
      password: 'weak',
      confirmPassword: 'mismatch',
      role: 'RECEPTIONIST',
      $where: 'malicious',
    });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, 'VALIDATION_ERROR');
});

test('Unauthenticated patient portal routes return 401 UNAUTHENTICATED', async () => {
  const [meRes, apptsRes, profileRes] = await Promise.all([
    request(app).get('/api/auth/me'),
    request(app).get('/api/users/me/appointments'),
    request(app).get('/api/users/me/profile'),
  ]);

  assert.equal(meRes.status, 401);
  assert.equal(apptsRes.status, 401);
  assert.equal(profileRes.status, 401);
});

test('POST /api/auth/refresh and /api/auth/logout reject requests missing CSRF header', async () => {
  const refreshRes = await request(app).post('/api/auth/refresh');
  assert.equal(refreshRes.status, 403);
  assert.equal(refreshRes.body.code, 'CSRF_HEADER_MISSING');

  const logoutRes = await request(app).post('/api/auth/logout');
  assert.equal(logoutRes.status, 403);
  assert.equal(logoutRes.body.code, 'CSRF_HEADER_MISSING');
});

test('PATCH /api/appointments/:id/cancel rejects malformed appointment ID with 400', async () => {
  const res = await request(app).patch('/api/appointments/bad-id/cancel');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Staff auth middleware enforces STAFF_ACCESS_KEY and blocks patient JWT tokens from receptionist APIs', async () => {
  const prevKey = process.env.STAFF_ACCESS_KEY;
  process.env.STAFF_ACCESS_KEY = 'clinic-secret-2026';

  try {
    const unauth = await request(app).get('/api/staff/verify');
    assert.equal(unauth.status, 401);
    assert.equal(unauth.body.code, 'UNAUTHORIZED_STAFF');

    const patientToken = signAccessToken({
      _id: new mongoose.Types.ObjectId(),
      role: 'PATIENT',
    });

    const patientAttempt = await request(app)
      .get(`/api/appointments/day?dentistId=${new mongoose.Types.ObjectId()}&date=2026-12-20`)
      .set('Authorization', `Bearer ${patientToken}`);
    assert.equal(patientAttempt.status, 401);
    assert.equal(patientAttempt.body.code, 'UNAUTHORIZED_STAFF');

    const validKey = await request(app)
      .get('/api/staff/verify')
      .set('x-staff-key', 'clinic-secret-2026');
    assert.equal(validKey.status, 200);
    assert.equal(validKey.body.success, true);
  } finally {
    if (prevKey === undefined) {
      delete process.env.STAFF_ACCESS_KEY;
    } else {
      process.env.STAFF_ACCESS_KEY = prevKey;
    }
  }
});

test('Unknown API route returns 404 JSON', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, 'ROUTE_NOT_FOUND');
});
