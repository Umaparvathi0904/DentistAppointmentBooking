import test from 'node:test';
import assert from 'node:assert/strict';

// Provide minimal sessionStorage shim for Node test environment
const store = new Map();
globalThis.sessionStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const {
  apiClient,
  cancelAppointment,
  cancelMyAppointment,
  isStaffEndpoint,
  setAccessToken,
  setAuthFailureHandler,
  setStaffAccessKey,
} = await import('../src/services/api.js');

test('isStaffEndpoint distinguishes patient cancellation from receptionist cancellation', () => {
  assert.equal(isStaffEndpoint('/users/me/appointments/67601234abcd5678ef901234/cancel'), false);
  assert.equal(isStaffEndpoint('/users/me/appointments'), false);
  assert.equal(isStaffEndpoint('/appointments'), false);

  assert.equal(isStaffEndpoint('/appointments/67601234abcd5678ef901234/cancel'), true);
  assert.equal(isStaffEndpoint('/appointments/day?dentistId=123&date=2026-12-17'), true);
  assert.equal(isStaffEndpoint('/staff/verify'), true);
});

test('cancelMyAppointment attaches Bearer access token and never attaches x-staff-key', async () => {
  const originalAdapter = apiClient.defaults.adapter;
  setAccessToken('patient-jwt-123');
  setStaffAccessKey('staff-secret');

  let capturedConfig = null;
  apiClient.defaults.adapter = async (config) => {
    capturedConfig = config;
    return {
      data: { success: true, appointment: { _id: 'appt-1', status: 'CANCELLED' } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  try {
    const res = await cancelMyAppointment('appt-1');
    assert.equal(res.success, true);
    assert.equal(capturedConfig.url, '/users/me/appointments/appt-1/cancel');
    assert.equal(capturedConfig.withCredentials, true);
    assert.equal(capturedConfig.headers.Authorization, 'Bearer patient-jwt-123');
    assert.equal(capturedConfig.headers['x-staff-key'], undefined);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
    setAccessToken('');
    setStaffAccessKey('');
  }
});

test('Receptionist cancelAppointment attaches x-staff-key and does not attach patient Bearer token', async () => {
  const originalAdapter = apiClient.defaults.adapter;
  setAccessToken('patient-jwt-123');
  setStaffAccessKey('staff-secret');

  let capturedConfig = null;
  apiClient.defaults.adapter = async (config) => {
    capturedConfig = config;
    return {
      data: { success: true, appointment: { _id: 'appt-1', status: 'CANCELLED' } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  try {
    const res = await cancelAppointment('appt-1');
    assert.equal(res.success, true);
    assert.equal(capturedConfig.url, '/appointments/appt-1/cancel');
    assert.equal(capturedConfig.headers['x-staff-key'], 'staff-secret');
    assert.equal(capturedConfig.headers.Authorization, undefined);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
    setAccessToken('');
    setStaffAccessKey('');
  }
});

test('Expired access token on cancelMyAppointment refreshes token and retries once cleanly', async () => {
  const originalAdapter = apiClient.defaults.adapter;
  setAccessToken('expired-jwt');
  const seenCalls = [];

  apiClient.defaults.adapter = async (config) => {
    seenCalls.push({
      url: config.url,
      auth: config.headers.Authorization,
    });

    if (config.url === '/auth/refresh') {
      return {
        data: { success: true, accessToken: 'fresh-jwt', user: { _id: 'u1', role: 'PATIENT' } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }

    if (config.url === '/users/me/appointments/appt-2/cancel' && config.headers.Authorization === 'Bearer expired-jwt') {
      const err = new Error('Token expired');
      err.config = config;
      err.response = {
        status: 401,
        data: { success: false, code: 'ACCESS_TOKEN_EXPIRED', message: 'Session access token expired.' },
      };
      throw err;
    }

    return {
      data: { success: true, appointment: { _id: 'appt-2', status: 'CANCELLED' } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };

  try {
    const res = await cancelMyAppointment('appt-2');
    assert.equal(res.success, true);
    assert.deepEqual(seenCalls, [
      { url: '/users/me/appointments/appt-2/cancel', auth: 'Bearer expired-jwt' },
      { url: '/auth/refresh', auth: undefined },
      { url: '/users/me/appointments/appt-2/cancel', auth: 'Bearer fresh-jwt' },
    ]);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
    setAccessToken('');
  }
});

test('Failed refresh during cancelMyAppointment triggers auth failure handler and avoids infinite loop', async () => {
  const originalAdapter = apiClient.defaults.adapter;
  setAccessToken('expired-jwt');
  let failureCount = 0;
  let refreshAttempts = 0;

  setAuthFailureHandler(() => {
    failureCount += 1;
  });

  apiClient.defaults.adapter = async (config) => {
    if (config.url === '/auth/refresh') {
      refreshAttempts += 1;
      const err = new Error('Refresh failed');
      err.config = config;
      err.response = {
        status: 401,
        data: { success: false, code: 'INVALID_REFRESH_TOKEN', message: 'Session expired.' },
      };
      throw err;
    }

    const err = new Error('Token expired');
    err.config = config;
    err.response = {
      status: 401,
      data: { success: false, code: 'ACCESS_TOKEN_EXPIRED', message: 'Session access token expired.' },
    };
    throw err;
  };

  try {
    await assert.rejects(() => cancelMyAppointment('appt-3'));
    assert.equal(refreshAttempts, 1);
    assert.equal(failureCount, 1);
  } finally {
    apiClient.defaults.adapter = originalAdapter;
    setAuthFailureHandler(null);
    setAccessToken('');
  }
});
