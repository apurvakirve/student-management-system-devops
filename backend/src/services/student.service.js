const { supabase, getAdminSupabaseClient } = require('../config/supabase');
const { initialStudentPassword } = require('../config/environment');

/**
 * Registers a new student with a mandatory, college-issued PRN.
 */
const createStudent = async (payload) => {
  const loginPassword =
    typeof payload.password === 'string' && payload.password.trim()
      ? payload.password.trim()
      : initialStudentPassword;
  if (!loginPassword || loginPassword.length < 8) {
    const err = new Error('Login password must be at least 8 characters.');
    err.statusCode = 400;
    throw err;
  }

  const adminSupabase = getAdminSupabaseClient();
  const {
    prn,
    first_name,
    middle_name = null,
    last_name,
    email,
    department,
    semester,
    admission_year,
    status = 'active',
  } = payload;

  const { data: existingPrn, error: prnError } = await adminSupabase
    .from('students')
    .select('id')
    .eq('prn', prn.trim())
    .maybeSingle();

  if (prnError) {
    const err = new Error(prnError.message);
    err.statusCode = 500;
    throw err;
  }
  if (existingPrn) {
    const err = new Error(`Student with PRN '${prn}' already exists.`);
    err.statusCode = 409;
    throw err;
  }

  let authUserId;
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const fullName = [first_name, middle_name, last_name].filter(Boolean).map((part) => part.trim()).join(' ');
    const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
      email: normalizedEmail,
      password: loginPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'student' },
    });

    if (authError || !authData.user) {
      const err = new Error(authError?.message || 'Unable to create student login.');
      err.statusCode = authError?.code === 'email_exists' ? 409 : 400;
      throw err;
    }

    authUserId = authData.user.id;
    const { error: profileError } = await adminSupabase.from('profiles').insert({
      id: authUserId,
      email: normalizedEmail,
      full_name: fullName,
      role: 'student',
      is_active: status === 'active',
      must_change_password: true,
    });
    if (profileError) {
      const err = new Error(profileError.message);
      err.statusCode = profileError.code === '23505' ? 409 : 400;
      throw err;
    }

    const { data, error } = await adminSupabase
      .from('students')
      .insert({
        prn: prn.trim(),
        first_name: first_name.trim(),
        middle_name: middle_name ? middle_name.trim() : null,
        last_name: last_name.trim(),
        email: normalizedEmail,
        department: department.trim(),
        semester: Number(semester),
        admission_year: Number(admission_year),
        status,
        profile_id: authUserId,
      })
      .select()
      .single();

    if (error || !data) {
      const err = new Error(error?.message || 'Unable to create student registration.');
      err.statusCode = error?.code === '23505' ? 409 : 400;
      throw err;
    }

    return data;
  } catch (error) {
    if (authUserId) {
      const { error: cleanupError } = await adminSupabase.auth.admin.deleteUser(authUserId);
      if (cleanupError) {
        console.error(`Student account rollback failed for ${authUserId}: ${cleanupError.message}`);
      }
    }
    throw error;
  }
};

/**
 * Lists students with search, filtering, and pagination.
 */
const listStudents = async ({ search, department, semester, status, page = 1, limit = 10 }) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('students')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (department) {
    query = query.eq('department', department);
  }
  if (semester) {
    query = query.eq('semester', Number(semester));
  }
  if (status) {
    query = query.eq('status', status);
  }
  if (search) {
    const term = search.trim();
    query = query.or(
      `prn.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }

  const totalRecords = count || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  return {
    students: data || [],
    meta: {
      page: currentPage,
      limit: pageSize,
      totalRecords,
      totalPages,
    },
  };
};

/**
 * Retrieves a single student by internal UUID.
 * Enforces ownership when requested by a student user.
 */
const getStudentById = async (studentId, requestingUser) => {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .single();

  if (error || !data) {
    const err = new Error('Student not found.');
    err.statusCode = 404;
    throw err;
  }

  if (requestingUser && requestingUser.role === 'student' && data.profile_id !== requestingUser.id) {
    const err = new Error('Forbidden: You can only access your own registration record.');
    err.statusCode = 403;
    throw err;
  }

  return data;
};

/**
 * Updates student registration details (PRN is immutable here).
 */
const updateStudent = async (studentId, payload) => {
  const allowedFields = [
    'first_name',
    'middle_name',
    'last_name',
    'email',
    'department',
    'semester',
    'admission_year',
    'status',
  ];

  const updates = { updated_at: new Date().toISOString() };
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  const { data, error } = await supabase
    .from('students')
    .update(updates)
    .eq('id', studentId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error(error?.message || 'Student not found.');
    err.statusCode = error ? 400 : 404;
    throw err;
  }

  return data;
};

/**
 * Soft-deactivates a student by setting status = 'inactive'.
 */
const deactivateStudent = async (studentId) => {
  const { data, error } = await supabase
    .from('students')
    .update({ status: 'inactive', updated_at: new Date().toISOString() })
    .eq('id', studentId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error('Student not found.');
    err.statusCode = 404;
    throw err;
  }

  return data;
};

/**
 * Placeholder for future Phase 4/5 integration:
 * Faculty will only see students enrolled in their assigned courses.
 */
const getStudentsForFacultyCourses = async () => {
  const err = new Error(
    'Course enrolment module is not yet implemented. Faculty student listing will be enabled in a future phase.'
  );
  err.statusCode = 501;
  throw err;
};

module.exports = {
  createStudent,
  listStudents,
  getStudentById,
  updateStudent,
  deactivateStudent,
  getStudentsForFacultyCourses,
};
