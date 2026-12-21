import { describe, expect, test } from 'vitest';
import { unwrapApiResponse } from '../src/services/resources';

describe('API response normalization', () => {
  test('keeps array data and converts backend pagination metadata', () => {
    expect(unwrapApiResponse({
      data: {
        success: true,
        data: [{ id: 'student-1' }],
        meta: { page: 2, limit: 10, totalRecords: 21, totalPages: 3 },
      },
    })).toEqual({
      data: [{ id: 'student-1' }],
      pagination: { page: 2, totalPages: 3, total: 21 },
    });
  });

  test('preserves null and object response data', () => {
    expect(unwrapApiResponse({ data: { success: true, data: null } })).toBeNull();
    expect(unwrapApiResponse({ data: { success: true, data: { id: 'student-1' } } })).toEqual({ id: 'student-1' });
  });
});
