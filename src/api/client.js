const BASE_URL = '/api';

const getToken = () => localStorage.getItem('auth_token');

const request = async (method, path, body = null) => {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error || 'Request failed'), { status: res.status });
  }

  return res.json();
};

const entityAPI = (basePath) => ({
  list: (sort, limit) => {
    const params = new URLSearchParams();
    if (sort) params.set('sort', sort);
    if (limit) params.set('limit', limit);
    const qs = params.toString();
    return request('GET', `${basePath}${qs ? '?' + qs : ''}`);
  },
  filter: (filters = {}, sort, limit) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v !== undefined && v !== null) params.set(k, v);
    if (sort) params.set('sort', sort);
    if (limit) params.set('limit', limit);
    const qs = params.toString();
    return request('GET', `${basePath}${qs ? '?' + qs : ''}`);
  },
  get: (id) => request('GET', `${basePath}/${id}`),
  create: (data) => request('POST', basePath, data),
  update: (id, data) => request('PATCH', `${basePath}/${id}`, data),
  delete: (id) => request('DELETE', `${basePath}/${id}`),
});

export const api = {
  auth: {
    login: (email, password) => request('POST', '/auth/login', { email, password }),
    register: (email, password, full_name) => request('POST', '/auth/register', { email, password, full_name }),
    me: () => request('GET', '/auth/me'),
    updateMe: (data) => request('PATCH', '/auth/me', data),
    getUsers: () => request('GET', '/auth/users'),
    updateUserRole: (id, role) => request('PATCH', `/auth/users/${id}/role`, { role }),
    logout: () => {
      localStorage.removeItem('auth_token');
      window.location.href = '/';
    },
    isAuthenticated: () => !!getToken(),
    setToken: (token) => localStorage.setItem('auth_token', token),
    getToken,
  },
  entities: {
    Patient: entityAPI('/patients'),
    Appointment: entityAPI('/appointments'),
    Audiogram: entityAPI('/audiograms'),
    ClinicalNote: entityAPI('/clinical-notes'),
    ClinicSettings: entityAPI('/clinic-settings'),
    Invoice: entityAPI('/invoices'),
    Message: entityAPI('/messages'),
    InsuranceType: entityAPI('/insurance-types'),
    MedicalHistory: entityAPI('/medical-histories'),
    PatientFile: entityAPI('/patient-files'),
    StaffPin: entityAPI('/staff-pins'),
    User: {
      list: () => request('GET', '/auth/users'),
      filter: () => request('GET', '/auth/users'),
      get: (id) => request('GET', `/auth/users/${id}`),
    },
  },
  integrations: {
    Core: {
      UploadFile: async ({ file }) => {
        const formData = new FormData();
        formData.append('file', file);
        const token = getToken();
        const res = await fetch(`${BASE_URL}/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });
        if (!res.ok) throw new Error('Upload failed');
        return res.json();
      },
    },
  },
};

export const db = api;
export default api;
