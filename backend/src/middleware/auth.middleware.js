const { supabase } = require('../config/supabase');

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
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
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
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  authenticate,
};
