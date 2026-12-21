const { getAdminSupabaseClient } = require('../config/supabase');
const { initialFacultyPassword } = require('../config/environment');

const createFaculty = async ({ email, full_name: fullName, faculty_code: facultyCode, department, password }) => {
  const loginPassword = typeof password === 'string' && password.trim() ? password.trim() : initialFacultyPassword;
  if (!loginPassword || loginPassword.length < 8) {
    const err = new Error('Login password must be at least 8 characters.');
    err.statusCode = 400;
    throw err;
  }

  const adminSupabase = getAdminSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();
  let authUserId;

  try {
    const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
      email: normalizedEmail,
      password: loginPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName.trim(), role: 'faculty' },
    });

    if (authError || !authData.user) {
      const err = new Error(authError?.message || 'Unable to create faculty login.');
      err.statusCode = authError?.code === 'email_exists' ? 409 : 400;
      throw err;
    }

    authUserId = authData.user.id;
    const { error: profileError } = await adminSupabase.from('profiles').insert({
      id: authUserId,
      email: normalizedEmail,
      full_name: fullName.trim(),
      role: 'faculty',
      is_active: true,
      must_change_password: true,
    });
    if (profileError) {
      const err = new Error(profileError.message);
      err.statusCode = profileError.code === '23505' ? 409 : 400;
      throw err;
    }

    const { data, error } = await adminSupabase
      .from('faculty')
      .insert({
        id: authUserId,
        faculty_code: facultyCode.trim(),
        department: department.trim(),
        assigned_courses: [],
      })
      .select('*, profiles!faculty_id_fkey(email, full_name, role, is_active)')
      .single();

    if (error || !data) {
      const err = new Error(error?.message || 'Unable to create faculty record.');
      err.statusCode = error?.code === '23505' ? 409 : 400;
      throw err;
    }

    return data;
  } catch (error) {
    if (authUserId) {
      const { error: cleanupError } = await adminSupabase.auth.admin.deleteUser(authUserId);
      if (cleanupError) {
        console.error(`Faculty account rollback failed for ${authUserId}: ${cleanupError.message}`);
      }
    }
    throw error;
  }
};

module.exports = { createFaculty };
