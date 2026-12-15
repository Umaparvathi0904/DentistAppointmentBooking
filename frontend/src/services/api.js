import axios from 'axios';

const API_BASE_URL =
  (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const STAFF_KEY_STORAGE = 'aranya_staff_access_key';

// Short-lived JWT access token is held strictly in memory (never localStorage/sessionStorage)
let inMemoryAccessToken = '';
let refreshPromise = null;
let authFailureHandler = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || '';
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setAuthFailureHandler(handler) {
  authFailureHandler = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'x-clinic-client': 'aranya-web',
  },
});

export function isStaffEndpoint(url = '') {
  const path = String(url).split('?')[0];
  return (
    path.startsWith('/staff') ||
    path.startsWith('/appointments/day') ||
    /^\/appointments\/[^/]+\/cancel$/.test(path)
  );
}

apiClient.interceptors.request.use((config) => {
  const url = config.url || '';

  // Attach staff access key only for receptionist endpoints
  if (isStaffEndpoint(url)) {
    const key = sessionStorage.getItem(STAFF_KEY_STORAGE);
    if (key) {
      config.headers['x-staff-key'] = key;
    }
    return config;
  }

  // Attach patient access token if available in memory (not needed for login/signup/refresh)
  if (
    inMemoryAccessToken &&
    !url.startsWith('/auth/login') &&
    !url.startsWith('/auth/signup') &&
    !url.startsWith('/auth/refresh')
  ) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  return config;
});

async function performTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = apiClient
      .post('/auth/refresh', null, { _skipAuthRetry: true })
      .then((res) => {
        const nextToken = res.data?.accessToken || '';
        setAccessToken(nextToken);
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const url = originalRequest?.url || '';

    const shouldAttemptRefresh =
      status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?._skipAuthRetry &&
      !isStaffEndpoint(url) &&
      !url.startsWith('/auth/login') &&
      !url.startsWith('/auth/signup') &&
      !url.startsWith('/auth/refresh') &&
      (code === 'ACCESS_TOKEN_EXPIRED' || code === 'UNAUTHENTICATED') &&
      Boolean(inMemoryAccessToken);

    if (shouldAttemptRefresh) {
      originalRequest._retry = true;
      try {
        await performTokenRefresh();
        if (typeof originalRequest.headers?.set === 'function') {
          originalRequest.headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
        } else {
          originalRequest.headers = {
            ...(originalRequest.headers || {}),
            Authorization: `Bearer ${inMemoryAccessToken}`,
          };
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        setAccessToken('');
        if (typeof authFailureHandler === 'function') {
          authFailureHandler();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function setStaffAccessKey(key) {
  if (key && key.trim()) {
    sessionStorage.setItem(STAFF_KEY_STORAGE, key.trim());
  } else {
    sessionStorage.removeItem(STAFF_KEY_STORAGE);
  }
}

export function getStaffAccessKey() {
  return sessionStorage.getItem(STAFF_KEY_STORAGE) || '';
}

export function extractApiError(
  error,
  fallbackMessage = 'Something went wrong. Please try again.'
) {
  if (error?.response?.data) {
    return {
      status: error.response.status,
      code: error.response.data.code || 'API_ERROR',
      message: error.response.data.message || fallbackMessage,
      errors: error.response.data.errors || [],
    };
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      status: 0,
      code: 'TIMEOUT',
      message:
        'The clinic server took too long to respond. Please check your connection and retry.',
      errors: [],
    };
  }

  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message:
      'Unable to reach the clinic booking server. Please verify the server is running and try again.',
    errors: [],
  };
}

// Public Dentist & Availability APIs
export async function fetchDentists() {
  const { data } = await apiClient.get('/dentists');
  return data;
}

export async function fetchAvailability({ dentistId, date }) {
  const { data } = await apiClient.get('/appointments/availability', {
    params: { dentistId, date },
  });
  return data;
}

// Patient Auth APIs
export async function signupPatientApi(payload) {
  const { data } = await apiClient.post('/auth/signup', payload, {
    _skipAuthRetry: true,
  });
  return data;
}

export async function loginPatientApi(payload) {
  const { data } = await apiClient.post('/auth/login', payload, {
    _skipAuthRetry: true,
  });
  return data;
}

export async function refreshSessionApi() {
  return performTokenRefresh();
}

export async function logoutPatientApi() {
  const { data } = await apiClient.post('/auth/logout', null, {
    _skipAuthRetry: true,
  });
  return data;
}

export async function fetchCurrentUserApi() {
  const { data } = await apiClient.get('/auth/me');
  return data;
}

// Authenticated Patient Appointment & Profile APIs
export async function bookAppointment(payload) {
  const { data } = await apiClient.post('/appointments', payload);
  return data;
}

export async function fetchMyAppointments() {
  const { data } = await apiClient.get('/users/me/appointments');
  return data;
}

export async function fetchMyAppointmentById(appointmentId) {
  const { data } = await apiClient.get(`/users/me/appointments/${appointmentId}`);
  return data;
}

export async function cancelMyAppointment(appointmentId) {
  const { data } = await apiClient.patch(`/users/me/appointments/${appointmentId}/cancel`);
  return data;
}

export async function fetchMyProfile() {
  const { data } = await apiClient.get('/users/me/profile');
  return data;
}

export async function updateMyProfile(payload) {
  const { data } = await apiClient.patch('/users/me/profile', payload);
  return data;
}

// Receptionist APIs (isolated with x-staff-key)
export async function fetchDayAppointments({
  dentistId,
  date,
  includeCancelled = false,
}) {
  const { data } = await apiClient.get('/appointments/day', {
    params: { dentistId, date, includeCancelled },
  });
  return data;
}

export async function cancelAppointment(appointmentId) {
  const { data } = await apiClient.patch(`/appointments/${appointmentId}/cancel`);
  return data;
}

export async function verifyStaffAccess() {
  const { data } = await apiClient.get('/staff/verify');
  return data;
}
