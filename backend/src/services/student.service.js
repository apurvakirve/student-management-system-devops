const { supabase } = require('../config/supabase');

/**
 * Registers a new student with a mandatory, college-issued PRN.
 */
const createStudent = async (payload) => {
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
    profile_id = null,
  } = payload;

  // Check for duplicate PRN
  const { data: existingPrn } = await supabase
    .from('students')
    .select('id')
    .eq('prn', prn.trim())
    .maybeSingle();

  if (existingPrn) {
    const err = new Error(`Student with PRN '${prn}' already exists.`);
    err.statusCode = 409;
    throw err;
  }

  const { data, error } = await supabase
    .from('students')
    .insert([
      {
        prn: prn.trim(),
        first_name: first_name.trim(),
        middle_name: middle_name ? middle_name.trim() : null,
        last_name: last_name.trim(),
        email: email.trim().toLowerCase(),
        department: department.trim(),
        semester: Number(semester),
        admission_year: Number(admission_year),
        status,
        profile_id,
      },
    ])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      const err = new Error('Duplicate PRN or email already exists.');
      err.statusCode = 409;
      throw err;
    }
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }

  return data;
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
    'profile_id',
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
