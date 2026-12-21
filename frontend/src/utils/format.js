export const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

export const studentName = (student = {}) =>
  [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ') || student.full_name || '';

// Indian academic year starts in June: Jan 2026 -> "2025-26", Aug 2026 -> "2026-27"
export function currentAcademicYear(date = new Date()) {
  const start = date.getMonth() >= 5 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export const gradeTone = (g) => (!g ? 'secondary' : g === 'F' ? 'danger' : g === 'O' || g === 'A+' ? 'success' : 'primary');

export const toNumberOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
