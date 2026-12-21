jest.mock('../../src/config/supabase', () => ({
  getAdminSupabaseClient: jest.fn(),
}));

const { getAdminSupabaseClient } = require('../../src/config/supabase');
const authService = require('../../src/services/auth.service');

describe('auth password change service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects passwords shorter than eight characters without calling Supabase', async () => {
    await expect(authService.changePassword('user-1', 'short')).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(getAdminSupabaseClient).not.toHaveBeenCalled();
  });

  test('updates the Auth password and clears the required-change flag', async () => {
    const updatedProfile = {
      id: 'user-1',
      must_change_password: false,
    };
    const profileQuery = {
      update: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: updatedProfile, error: null }),
    };
    const adminClient = {
      auth: {
        admin: {
          updateUserById: jest.fn().mockResolvedValue({ error: null }),
        },
      },
      from: jest.fn().mockReturnValue(profileQuery),
    };
    getAdminSupabaseClient.mockReturnValue(adminClient);

    await expect(authService.changePassword('user-1', 'new-secure-password')).resolves.toBe(
      updatedProfile
    );

    expect(adminClient.auth.admin.updateUserById).toHaveBeenCalledWith('user-1', {
      password: 'new-secure-password',
    });
    expect(profileQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({ must_change_password: false })
    );
    expect(profileQuery.eq).toHaveBeenCalledWith('id', 'user-1');
  });
});
