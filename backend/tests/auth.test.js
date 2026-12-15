const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  signupPatient,
  loginPatient,
  refreshSession,
  logoutPatient,
} = require('../services/authService');
const { validateSignup } = require('../validators/authValidator');
const { createAuthMiddleware } = require('../middleware/authMiddleware');
const { createInMemoryStore } = require('./helpers/inMemoryModels');

test('Patient signup hashes password, normalizes email, enforces PATIENT role, and issues tokens', async () => {
  const { users, UserModel } = createInMemoryStore();

  const res = await signupPatient(
    {
      name: 'Riya Kapoor',
      email: 'Riya.Kapoor@Example.COM',
      phone: '9876543210',
      password: 'Smile@2026!',
    },
    { UserModel }
  );

  assert.equal(res.user.email, 'riya.kapoor@example.com');
  assert.equal(res.user.role, 'PATIENT');
  assert.equal(res.user.password, undefined);
  assert.ok(res.accessToken);
  assert.ok(res.refreshToken);

  // Stored password in DB must be bcrypt hash, never plaintext
  assert.notEqual(users[0].password, 'Smile@2026!');
  assert.ok(users[0].password.startsWith('$2'));
});

test('Duplicate email registration is rejected with 409 EMAIL_ALREADY_EXISTS', async () => {
  const { UserModel } = createInMemoryStore();

  await signupPatient(
    {
      name: 'Riya Kapoor',
      email: 'riya@example.com',
      phone: '9876543210',
      password: 'Smile@2026!',
    },
    { UserModel }
  );

  await assert.rejects(
    () =>
      signupPatient(
        {
          name: 'Another Riya',
          email: 'RIYA@example.com',
          phone: '9811111111',
          password: 'Smile@2026!',
        },
        { UserModel }
      ),
    (err) => err.statusCode === 409 && err.code === 'EMAIL_ALREADY_EXISTS'
  );
});

test('Signup validator rejects weak passwords and mismatched confirmPassword', () => {
  const weak = validateSignup({
    name: 'Aarav',
    email: 'aarav@example.com',
    phone: '9876543210',
    password: 'password1', // missing uppercase and special char
    confirmPassword: 'password1',
  });
  assert.equal(weak.valid, false);
  assert.equal(weak.errors[0].field, 'password');

  const mismatch = validateSignup({
    name: 'Aarav',
    email: 'aarav@example.com',
    phone: '9876543210',
    password: 'Smile@2026!',
    confirmPassword: 'Different@2026!',
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.errors[0].field, 'confirmPassword');
});

test('Patient login succeeds with valid credentials and rejects wrong password with generic 401', async () => {
  const { UserModel } = createInMemoryStore();

  await signupPatient(
    {
      name: 'Devansh Nair',
      email: 'devansh@example.com',
      phone: '9820012345',
      password: 'Dental#2026!',
    },
    { UserModel }
  );

  const loggedIn = await loginPatient(
    { email: 'DEVANSH@example.com', password: 'Dental#2026!' },
    { UserModel }
  );
  assert.equal(loggedIn.user.email, 'devansh@example.com');
  assert.ok(loggedIn.accessToken);
  assert.ok(loggedIn.refreshToken);

  await assert.rejects(
    () =>
      loginPatient(
        { email: 'devansh@example.com', password: 'WrongPassword1!' },
        { UserModel }
      ),
    (err) => err.statusCode === 401 && err.code === 'INVALID_CREDENTIALS'
  );

  await assert.rejects(
    () =>
      loginPatient(
        { email: 'missing@example.com', password: 'Dental#2026!' },
        { UserModel }
      ),
    (err) => err.statusCode === 401 && err.code === 'INVALID_CREDENTIALS'
  );
});

test('Refresh token rotates on use, rejects reused old token, and revokes on logout', async () => {
  const { UserModel } = createInMemoryStore();

  const signedUp = await signupPatient(
    {
      name: 'Kavya Menon',
      email: 'kavya@example.com',
      phone: '9845012345',
      password: 'Clinic@2026!',
    },
    { UserModel }
  );

  const refreshed = await refreshSession(signedUp.refreshToken, { UserModel });
  assert.ok(refreshed.accessToken);
  assert.ok(refreshed.refreshToken);
  assert.notEqual(refreshed.refreshToken, signedUp.refreshToken);

  // Old rotated refresh token must no longer be accepted
  await assert.rejects(
    () => refreshSession(signedUp.refreshToken, { UserModel }),
    (err) => err.statusCode === 401 && err.code === 'INVALID_REFRESH_TOKEN'
  );

  // Logout revokes current refresh token
  await logoutPatient(refreshed.refreshToken, { UserModel });
  await assert.rejects(
    () => refreshSession(refreshed.refreshToken, { UserModel }),
    (err) => err.statusCode === 401 && err.code === 'INVALID_REFRESH_TOKEN'
  );
});

test('Role authorization middleware rejects non-PATIENT roles with 403 FORBIDDEN_ROLE', async () => {
  const { users, UserModel } = createInMemoryStore([], [
    {
      _id: new mongoose.Types.ObjectId(),
      name: 'Reception Staff',
      email: 'staff@clinic.in',
      phone: '9876500000',
      password: 'hashed',
      role: 'RECEPTIONIST',
      isActive: true,
    },
  ]);

  const { signAccessToken } = require('../utils/tokenUtils');
  const staffToken = signAccessToken(users[0]);
  const middleware = createAuthMiddleware({ allowedRoles: ['PATIENT'], UserModel });

  let capturedErr = null;
  await middleware(
    { get: (h) => (h.toLowerCase() === 'authorization' ? `Bearer ${staffToken}` : '') },
    {},
    (err) => {
      capturedErr = err;
    }
  );

  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);
  assert.equal(capturedErr.code, 'FORBIDDEN_ROLE');
});
