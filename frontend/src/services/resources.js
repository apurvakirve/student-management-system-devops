import api from './api';
import { downloadBlob } from '../utils/format';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body) => api.post(url, body).then((r) => r.data);
const put = (url, body) => api.put(url, body).then((r) => r.data);
const del = (url, params) => api.delete(url, { params }).then((r) => r.data);
const upload = (url, field, file, extra = {}) => {
  const form = new FormData();
  form.append(field, file);
  Object.entries(extra).forEach(([k, v]) => form.append(k, v));
  return api.post(url, form).then((r) => r.data);
};

export async function download(url, params, filename) {
  const res = await api.get(url, { params, responseType: 'blob' });
  downloadBlob(res.data, filename);
}

export const authApi = {
  login: (body) => post('/auth/login', body),
  logout: () => post('/auth/logout'),
  me: () => get('/auth/me'),
  changePassword: (body) => post('/auth/change-password', body),
};

export const studentsApi = {
  list: (p) => get('/students', p),
  get: (id) => get(`/students/${id}`),
  create: (b) => post('/students', b),
  update: (id, b) => put(`/students/${id}`, b),
  remove: (id, permanent = false) => del(`/students/${id}`, { permanent }),
  getDetails: (id) => get(`/students/${id}/personal-details`),
  updateDetails: (id, b) => put(`/students/${id}/personal-details`, b),
  uploadPhoto: (id, file) => upload(`/students/${id}/photo`, 'photo', file),
  documents: (id) => get(`/students/${id}/documents`),
  uploadDocument: (id, file, docType) => upload(`/students/${id}/documents`, 'document', file, { doc_type: docType }),
  deleteDocument: (id, docId) => del(`/students/${id}/documents/${docId}`),
};

export const facultyApi = {
  list: (p) => get('/faculty', p),
  create: (b) => post('/faculty', b),
  update: (id, b) => put(`/faculty/${id}`, b),
  remove: (id) => del(`/faculty/${id}`),
  me: () => get('/faculty/me'),
  updateMe: (b) => put('/faculty/me', b),
};

export const coursesApi = {
  list: (p) => get('/courses', p),
  create: (b) => post('/courses', b),
  update: (id, b) => put(`/courses/${id}`, b),
  remove: (id) => del(`/courses/${id}`),
  assignFaculty: (id, b) => post(`/courses/${id}/faculty`, b),
  unassignFaculty: (id, assignmentId) => del(`/courses/${id}/faculty/${assignmentId}`),
};

export const enrolmentsApi = {
  list: (p) => get('/enrolments', p),
  byStudent: (id) => get(`/enrolments/student/${id}`),
  byCourse: (id, p) => get(`/enrolments/course/${id}`, p),
  create: (b) => post('/enrolments', b),
  remove: (id) => del(`/enrolments/${id}`),
};

export const recordsApi = {
  list: (p) => get('/academic-records', p),
  byStudent: (id) => get(`/academic-records/student/${id}`),
  update: (id, b) => put(`/academic-records/${id}`, b),
  bulk: (b) => post('/academic-records/bulk', b),
};

export const reportsApi = {
  course: (id, p) => get(`/reports/course/${id}`, p),
  semester: (p) => get('/reports/semester', p),
};

export const attendanceApi = {
  course: (id, date) => get(`/attendance/course/${id}`, { date }),
  student: (id) => get(`/attendance/student/${id}`),
  mark: (b) => post('/attendance', b),
};

export const announcementsApi = {
  list: (p) => get('/announcements', p),
  create: (b) => post('/announcements', b),
  remove: (id) => del(`/announcements/${id}`),
};

export const dashboardApi = { get: () => get('/dashboard') };
