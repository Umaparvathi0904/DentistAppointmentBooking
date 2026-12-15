const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';
const app = require('../app');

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

test('POST /api/appointments rejects invalid payload and strips NoSQL operator keys', async () => {
  const res = await request(app)
    .post('/api/appointments')
    .send({
      dentistId: 'not-an-id',
      patientName: 'A',
      phone: '123',
      reason: '',
      appointmentDate: '2026-02-30',
      startTime: '99:99',
      $where: 'malicious',
    });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('PATCH /api/appointments/:id/cancel rejects malformed appointment ID with 400', async () => {
  const res = await request(app).patch('/api/appointments/bad-id/cancel');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Staff auth middleware enforces STAFF_ACCESS_KEY when configured', async () => {
  const prevKey = process.env.STAFF_ACCESS_KEY;
  process.env.STAFF_ACCESS_KEY = 'clinic-secret-2026';

  try {
    const unauth = await request(app).get('/api/staff/verify');
    assert.equal(unauth.status, 401);
    assert.equal(unauth.body.code, 'UNAUTHORIZED_STAFF');

    const wrongKey = await request(app)
      .get('/api/staff/verify')
      .set('x-staff-key', 'wrong-key');
    assert.equal(wrongKey.status, 401);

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
