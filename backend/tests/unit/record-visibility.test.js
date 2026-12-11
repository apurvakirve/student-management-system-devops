jest.mock('../../src/config/supabase', () => ({
  supabase: { from: jest.fn() },
}));

const { supabase } = require('../../src/config/supabase');
const { applyRecordVisibility } = require('../../src/utils/record-visibility');

describe('Record Visibility', () => {
  let query;

  beforeEach(() => {
    jest.clearAllMocks();
    query = {
      in: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      then: jest.fn(() => {
        throw new Error('Query builder must not execute while applying visibility.');
      }),
    };
  });

  test('leaves admin queries unrestricted', async () => {
    await expect(applyRecordVisibility(query, { role: 'admin' })).resolves.toEqual({
      query,
      hasRecords: true,
    });
    expect(supabase.from).not.toHaveBeenCalled();
    expect(query.then).not.toHaveBeenCalled();
  });

  test('filters faculty records to assigned courses', async () => {
    supabase.from.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          data: [{ course_id: 'course-1' }, { course_id: 'course-2' }],
        }),
      }),
    });

    await expect(
      applyRecordVisibility(query, { role: 'faculty', id: 'faculty-1' })
    ).resolves.toEqual({ query, hasRecords: true });
    expect(query.in).toHaveBeenCalledWith('course_id', ['course-1', 'course-2']);
    expect(query.then).not.toHaveBeenCalled();
  });

  test('returns no query when a faculty member has no course assignments', async () => {
    supabase.from.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ data: [] }),
      }),
    });

    await expect(
      applyRecordVisibility(query, { role: 'faculty', id: 'faculty-1' })
    ).resolves.toEqual({ query, hasRecords: false });
  });

  test('filters student records to the profile-linked student', async () => {
    supabase.from.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({ data: { id: 'student-1' } }),
        }),
      }),
    });

    await expect(
      applyRecordVisibility(query, { role: 'student', id: 'profile-1' })
    ).resolves.toEqual({ query, hasRecords: true });
    expect(query.eq).toHaveBeenCalledWith('student_id', 'student-1');
    expect(query.then).not.toHaveBeenCalled();
  });

  test('returns no query when a student profile has no linked student', async () => {
    supabase.from.mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({ data: null }),
        }),
      }),
    });

    await expect(
      applyRecordVisibility(query, { role: 'student', id: 'profile-1' })
    ).resolves.toEqual({ query, hasRecords: false });
  });
});
