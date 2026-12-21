const {
  supabase,
  createUserSupabaseClient,
  runWithSupabaseClient,
} = require('../config/supabase');

/**
 * Verifies the Supabase Bearer token from the Authorization header,
 * loads the user's profile from `profiles`, and ensures the account is active.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('Authorization token is missing or malformed.');
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.split(' ')[1];

    // Verify token with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.getUser(token);

    if (authError || !authData?.user) {
      const error = new Error('Invalid or expired authentication token.');
      error.statusCode = 401;
      return next(error);
    }

    // Retrieve user profile and role
    const requestSupabase = createUserSupabaseClient(token);
    const { data: profile, error: profileError } = await requestSupabase
      .from('profiles')
      .select('id, email, full_name, role, is_active, must_change_password')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      const error = new Error('User profile not found.');
      error.statusCode = 403;
      return next(error);
    }

    if (!profile.is_active) {
      const error = new Error('Account is deactivated. Please contact an administrator.');
      error.statusCode = 403;
      return next(error);
    }

    req.user = profile;
    req.accessToken = token;
    req.supabase = requestSupabase;

    const allowedDuringPasswordChange = [
      '/api/auth/me',
      '/api/auth/change-password',
      '/api/auth/logout',
    ];
    if (
      profile.must_change_password &&
      !allowedDuringPasswordChange.includes(req.originalUrl.split('?')[0])
    ) {
      const error = new Error('You must change your initial password before continuing.');
      error.statusCode = 403;
      error.code = 'PASSWORD_CHANGE_REQUIRED';
      return next(error);
    }

    runWithSupabaseClient(requestSupabase, next);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  authenticate,
};
