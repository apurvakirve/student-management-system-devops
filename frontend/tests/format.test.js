import { describe, expect, test } from 'vitest';
import { currentAcademicYear, gradeTone, initials, studentName, toNumberOrNull } from '../src/utils/format';

describe('format helpers', () => {
  test('academic year rolls over in June', () => {
    expect(currentAcademicYear(new Date('2026-01-15'))).toBe('2025-26');
    expect(currentAcademicYear(new Date('2026-08-01'))).toBe('2026-27');
  });
  test('initials', () => expect(initials('Aarav Mehta')).toBe('AM'));
  test('student name is composed from the database name columns', () => {
    expect(studentName({ first_name: 'Aarav', middle_name: 'Ramesh', last_name: 'Sharma' })).toBe('Aarav Ramesh Sharma');
    expect(studentName({ first_name: 'Aarav', last_name: 'Sharma' })).toBe('Aarav Sharma');
  });
  test('grade tone', () => {
    expect(gradeTone('F')).toBe('danger');
    expect(gradeTone(null)).toBe('secondary');
  });
  test('blank marks become null', () => {
    expect(toNumberOrNull('')).toBeNull();
    expect(toNumberOrNull('12.5')).toBe(12.5);
  });
});
