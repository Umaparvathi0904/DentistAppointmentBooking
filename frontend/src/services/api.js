import axios from 'axios';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const STAFF_KEY_STORAGE = 'aranya_staff_access_key';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach staff access key if stored in sessionStorage for receptionist routes
apiClient.interceptors.request.use((config) => {
  const key = sessionStorage.getItem(STAFF_KEY_STORAGE);
  if (key) {
    config.headers['x-staff-key'] = key;
  }
  return config;
});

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

export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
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
      message: 'The clinic server took too long to respond. Please check your connection and retry.',
      errors: [],
    };
  }

  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message: 'Unable to reach the clinic booking server. Please verify the server is running and try again.',
    errors: [],
  };
}

// Primary API Methods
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

export async function bookAppointment(payload) {
  const { data } = await apiClient.post('/appointments', payload);
  return data;
}

export async function fetchDayAppointments({ dentistId, date, includeCancelled = false }) {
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
