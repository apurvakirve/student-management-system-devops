const { supabase } = require('../config/supabase');

/**
 * Enrols a student in an active course, validating:
 * - Student exists
 * - Course exists and is active
 * - Course semester matches enrolment semester
 * - No duplicate enrolment for (student_id, course_id, semester, academic_year)
 */
const createEnrolment = async ({ student_id, course_id, semester, academic_year, status = 'enrolled' }) => {
  const { data: student, error: studentErr } = await supabase
    .from('students')
    .select('id, status')
    .eq('id', student_id)
    .single();

  if (studentErr || !student) {
    const err = new Error('Student not found.');
    err.statusCode = 404;
    throw err;
  }

  const { data: course, error: courseErr } = await supabase
    .from('courses')
    .select('id, semester, status')
    .eq('id', course_id)
    .single();

  if (courseErr || !course) {
    const err = new Error('Course not found.');
    err.statusCode = 404;
    throw err;
  }

  if (course.status !== 'active') {
    const err = new Error('Cannot enrol in an inactive course.');
    err.statusCode = 400;
    throw err;
  }

  if (Number(course.semester) !== Number(semester)) {
    const err = new Error(
      `Enrolment semester (${semester}) must match course semester (${course.semester}).`
    );
    err.statusCode = 400;
    throw err;
  }

  const { data: existing } = await supabase
    .from('course_enrolments')
    .select('id')
    .eq('student_id', student_id)
    .eq('course_id', course_id)
    .eq('semester', Number(semester))
    .eq('academic_year', academic_year.trim())
    .maybeSingle();

  if (existing) {
    const err = new Error('Student is already enrolled in this course for the given semester and academic year.');
    err.statusCode = 409;
    throw err;
  }

  const { data, error } = await supabase
    .from('course_enrolments')
    .insert([
      {
        student_id,
        course_id,
        semester: Number(semester),
        academic_year: academic_year.trim(),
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

const listEnrolments = async (requestingUser, filters = {}) => {
  const { semester, academic_year, status } = filters;

  let query = supabase
    .from('course_enrolments')
    .select('*, students(id, prn, first_name, last_name, email), courses(id, course_code, course_name, department, semester)')
    .order('enrolled_at', { ascending: false });

  if (semester) query = query.eq('semester', Number(semester));
  if (academic_year) query = query.eq('academic_year', academic_year.trim());
  if (status) query = query.eq('status', status);

  if (requestingUser.role === 'faculty') {
    const { data: assignments } = await supabase
      .from('faculty_courses')
      .select('course_id')
      .eq('faculty_id', requestingUser.id);
    const courseIds = (assignments || []).map((a) => a.course_id);
    if (courseIds.length === 0) return [];
    query = query.in('course_id', courseIds);
  } else if (requestingUser.role === 'student') {
    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('profile_id', requestingUser.id)
      .maybeSingle();
    if (!student) return [];
    query = query.eq('student_id', student.id);
  }

  const { data, error } = await query;
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }
  return data || [];
};

const getEnrolmentsByStudent = async (studentId, requestingUser, filters = {}) => {
  if (requestingUser.role === 'student') {
    const { data: student } = await supabase
      .from('students')
      .select('id, profile_id')
      .eq('id', studentId)
      .single();

    if (!student || student.profile_id !== requestingUser.id) {
      const err = new Error('Forbidden: You can only view your own enrolments.');
      err.statusCode = 403;
      throw err;
    }
  }

  let query = supabase
    .from('course_enrolments')
    .select('*, courses(id, course_code, course_name, department, semester, credits)')
    .eq('student_id', studentId)
    .order('semester', { ascending: true });

  if (filters.semester) query = query.eq('semester', Number(filters.semester));
  if (filters.academic_year) query = query.eq('academic_year', filters.academic_year.trim());

  const { data, error } = await query;
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }
  return data || [];
};

const getEnrolmentsByCourse = async (courseId, requestingUser) => {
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

  const { data, error } = await supabase
    .from('course_enrolments')
    .select('*, students(id, prn, first_name, last_name, email, department, semester)')
    .eq('course_id', courseId)
    .order('enrolled_at', { ascending: false });

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }
  return data || [];
};

const updateEnrolment = async (enrolmentId, payload) => {
  const allowedFields = ['semester', 'academic_year', 'status'];
  const updates = { updated_at: new Date().toISOString() };
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  const { data, error } = await supabase
    .from('course_enrolments')
    .update(updates)
    .eq('id', enrolmentId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error(error?.message || 'Enrolment not found.');
    err.statusCode = error ? 400 : 404;
    throw err;
  }
  return data;
};

const cancelEnrolment = async (enrolmentId) => {
  const { data, error } = await supabase
    .from('course_enrolments')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', enrolmentId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error('Enrolment not found.');
    err.statusCode = 404;
    throw err;
  }
  return data;
};

module.exports = {
  createEnrolment,
  listEnrolments,
  getEnrolmentsByStudent,
  getEnrolmentsByCourse,
  updateEnrolment,
  cancelEnrolment,
};
