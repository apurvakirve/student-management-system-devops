const {
  supabase,
  createUserSupabaseClient,
  getAdminSupabaseClient,
} = require('../config/supabase');

/**
 * Authenticates a user (Admin, Faculty, or Student) with email and password.
 * Verifies that the user's profile exists and is active.
 */
const loginUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    const err = new Error(error?.message || 'Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const userSupabase = createUserSupabaseClient(data.session.access_token);
  const { data: profile, error: profileError } = await userSupabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, must_change_password')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    const err = new Error('User profile not found.');
    err.statusCode = 403;
    throw err;
  }

  if (!profile.is_active) {
    const err = new Error('Account is deactivated. Please contact an administrator.');
    err.statusCode = 403;
    throw err;
  }

  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresIn: data.session.expires_in,
    user: profile,
  };
};

/**
 * Signs out the current session.
 */
const logoutUser = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }
};

/**
 * Sends a password reset email via Supabase Auth.
 */
const resetPassword = async (email) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }
};

const changePassword = async (userId, newPassword) => {
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    const err = new Error('New password must be at least 8 characters long.');
    err.statusCode = 400;
    throw err;
  }

  const adminSupabase = getAdminSupabaseClient();
  const { error: authError } = await adminSupabase.auth.admin.updateUserById(userId, {
    password: newPassword,
  });

  if (authError) {
    const err = new Error(authError.message);
    err.statusCode = 400;
    throw err;
  }

  const { data, error } = await adminSupabase
    .from('profiles')
    .update({
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('id, email, full_name, role, is_active, must_change_password, password_changed_at')
    .single();

  if (error || !data) {
    const err = new Error(error?.message || 'Unable to update password-change status.');
    err.statusCode = 500;
    throw err;
  }

  return data;
};

/**
 * Retrieves the authenticated user's profile along with role-specific details.
 */
const getUserProfile = async (user, db = supabase) => {
  const result = { ...user };

  if (user.role === 'student') {
    const { data: studentDetails, error } = await db
      .from('students')
      .select('id, prn, first_name, middle_name, last_name, department, semester, admission_year, status')
      .eq('profile_id', user.id)
      .maybeSingle();
    if (error) {
      const err = new Error(error.message);
      err.statusCode = 500;
      throw err;
    }
    result.studentDetails = studentDetails || null;
  } else if (user.role === 'faculty') {
    const { data: facultyDetails, error } = await db
      .from('faculty')
      .select('faculty_code, department, assigned_courses')
      .eq('id', user.id)
      .maybeSingle();
    if (error) {
      const err = new Error(error.message);
      err.statusCode = 500;
      throw err;
    }
    result.facultyDetails = facultyDetails || null;
  }

  return result;
};

/**
 * Activates or deactivates a user account (Admin-only).
 */
const updateUserStatus = async (userId, isActive, db = supabase) => {
  const { data, error } = await db
    .from('profiles')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id, email, full_name, role, is_active, must_change_password')
    .single();

  if (error || !data) {
    const err = new Error(error?.message || 'User not found.');
    err.statusCode = 404;
    throw err;
  }

  return data;
};

module.exports = {
  loginUser,
  logoutUser,
  resetPassword,
  changePassword,
  getUserProfile,
  updateUserStatus,
};
