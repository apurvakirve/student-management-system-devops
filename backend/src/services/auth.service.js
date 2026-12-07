const { supabase } = require('../config/supabase');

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

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active')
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

/**
 * Retrieves the authenticated user's profile along with role-specific details.
 */
const getUserProfile = async (user) => {
  const result = { ...user };

  if (user.role === 'student') {
    const { data: studentDetails } = await supabase
      .from('students')
      .select('student_code, department, enrollment_year')
      .eq('id', user.id)
      .single();
    result.studentDetails = studentDetails || null;
  } else if (user.role === 'faculty') {
    const { data: facultyDetails } = await supabase
      .from('faculty')
      .select('faculty_code, department, assigned_courses')
      .eq('id', user.id)
      .single();
    result.facultyDetails = facultyDetails || null;
  }

  return result;
};

/**
 * Activates or deactivates a user account (Admin-only).
 */
const updateUserStatus = async (userId, isActive) => {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id, email, full_name, role, is_active')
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
  getUserProfile,
  updateUserStatus,
};
