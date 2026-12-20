export const NAME_REGEX = /^[A-Za-z .']+$/;
export const PHONE_REGEX = /^\d{10}$/;
export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const CONTROL_KEYS = new Set([
  'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End',
]);

// Strip everything except letters (A-Z, a-z), spaces, dots, and apostrophes.
export const sanitizeName = (value = '') => String(value).replace(/[^A-Za-z .']/g, '');

// Strip everything except digits (0-9) and cap at 10 characters.
export const sanitizePhone = (value = '') => String(value).replace(/\D/g, '').slice(0, 10);

export function blockInvalidNameKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || CONTROL_KEYS.has(e.key)) return;
  if (e.key.length === 1 && !NAME_REGEX.test(e.key)) {
    e.preventDefault();
  }
}

export function blockInvalidPhoneKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || CONTROL_KEYS.has(e.key)) return;
  if (e.key.length === 1 && !/^\d$/.test(e.key)) {
    e.preventDefault();
  }
}

// Intercept paste so non-matching characters are stripped before browser maxLength truncates digits.
export function handleSanitizedPaste(e, sanitizer, onValue) {
  e.preventDefault();
  const pasted = e.clipboardData?.getData('text') ?? '';
  const el = e.currentTarget;
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const next = el.value.slice(0, start) + pasted + el.value.slice(end);
  onValue(sanitizer(next));
}

export function validateName(value, { required = false, label = 'Name' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (!NAME_REGEX.test(trimmed)) return `${label} can only contain letters, spaces, dots, and apostrophes.`;
  return '';
}

export function validatePhone(value, { required = false, label = 'Phone number' } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) return required ? `${label} is required.` : '';
  if (!/^\d+$/.test(raw)) return `${label} can only contain digits (0-9).`;
  if (!PHONE_REGEX.test(raw)) return `${label} must be exactly 10 digits.`;
  return '';
}

export function validateEmail(value, { required = true, label = 'Email' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (!EMAIL_REGEX.test(trimmed)) return `Enter a valid ${label.toLowerCase()} address (e.g. name@college.edu).`;
  return '';
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);
