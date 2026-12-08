const { supabase } = require('../config/supabase');

const createCourse = async (payload) => {
  const {
    course_code,
    course_name,
    description = null,
    department,
    semester,
    credits,
    status = 'active',
  } = payload;

  const { data: existing } = await supabase
    .from('courses')
    .select('id')
    .eq('course_code', course_code.trim().toUpperCase())
    .maybeSingle();

  if (existing) {
    const err = new Error(`Course with code '${course_code}' already exists.`);
    err.statusCode = 409;
    throw err;
  }

  const { data, error } = await supabase
    .from('courses')
    .insert([
      {
        course_code: course_code.trim().toUpperCase(),
        course_name: course_name.trim(),
        description,
        department: department.trim(),
        semester: Number(semester),
        credits: Number(credits),
        status,
      },
    ])
    .select()
    .single();

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }

  return data;
};

/**
 * Lists courses based on the requesting user's role:
 * - Admin: all courses (with optional department/semester/status filters)
 * - Faculty: only courses assigned to them in faculty_courses
 * - Student: only active/available courses
 */
const listCourses = async (requestingUser, filters = {}) => {
  const { department, semester, status } = filters;

  if (requestingUser.role === 'faculty') {
    const { data: assignments, error: assignErr } = await supabase
      .from('faculty_courses')
      .select('course_id')
      .eq('faculty_id', requestingUser.id);

    if (assignErr) {
      const err = new Error(assignErr.message);
      err.statusCode = 500;
      throw err;
    }

    const courseIds = (assignments || []).map((a) => a.course_id);
    if (courseIds.length === 0) {
      return [];
    }

    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .in('id', courseIds)
      .order('course_code', { ascending: true });

    if (error) {
      const err = new Error(error.message);
      err.statusCode = 500;
      throw err;
    }
    return data || [];
  }

  let query = supabase.from('courses').select('*').order('course_code', { ascending: true });

  if (requestingUser.role === 'student') {
    query = query.eq('status', 'active');
  } else if (status) {
    query = query.eq('status', status);
  }

  if (department) query = query.eq('department', department);
  if (semester) query = query.eq('semester', Number(semester));

  const { data, error } = await query;
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }

  return data || [];
};

/**
 * Retrieves a single course by ID, enforcing role visibility:
 * - Faculty: only if assigned to this course
 * - Student: only if course is active
 */
const getCourseById = async (courseId, requestingUser) => {
  const { data: course, error } = await supabase
    .from('courses')
    .select('*')
    .eq('id', courseId)
    .single();

  if (error || !course) {
    const err = new Error('Course not found.');
    err.statusCode = 404;
    throw err;
  }

  if (requestingUser.role === 'student' && course.status !== 'active') {
    const err = new Error('Forbidden: Course is not available.');
    err.statusCode = 403;
    throw err;
  }

  if (requestingUser.role === 'faculty') {
    const { data: assignment } = await supabase
      .from('faculty_courses')
      .select('id')
      .eq('faculty_id', requestingUser.id)
      .eq('course_id', courseId)
      .maybeSingle();

    if (!assignment) {
      const err = new Error('Forbidden: You are not assigned to this course.');
      err.statusCode = 403;
      throw err;
    }
  }

  return course;
};

const updateCourse = async (courseId, payload) => {
  const allowedFields = [
    'course_code',
    'course_name',
    'description',
    'department',
    'semester',
    'credits',
    'status',
  ];

  const updates = { updated_at: new Date().toISOString() };
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] =
        field === 'course_code' ? payload[field].trim().toUpperCase() : payload[field];
    }
  }

  const { data, error } = await supabase
    .from('courses')
    .update(updates)
    .eq('id', courseId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error(error?.message || 'Course not found.');
    err.statusCode = error ? 400 : 404;
    throw err;
  }

  return data;
};

const deactivateCourse = async (courseId) => {
  const { data, error } = await supabase
    .from('courses')
    .update({ status: 'inactive', updated_at: new Date().toISOString() })
    .eq('id', courseId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error('Course not found.');
    err.statusCode = 404;
    throw err;
  }

  return data;
};

module.exports = {
  createCourse,
  listCourses,
  getCourseById,
  updateCourse,
  deactivateCourse,
};
