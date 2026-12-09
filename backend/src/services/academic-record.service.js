const { supabase } = require('../config/supabase');
const { calculateAcademicTotals } = require('../utils/grade-calculator');

const ensureFacultyAssigned = async (facultyId, courseId) => {
  const { data: assignment } = await supabase
    .from('faculty_courses')
    .select('id')
    .eq('faculty_id', facultyId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (!assignment) {
    const err = new Error('Forbidden: Only assigned faculty can modify marks for this course.');
    err.statusCode = 403;
    throw err;
  }
};

const createAcademicRecord = async (payload, requestingUser) => {
  const {
    student_id,
    course_id,
    semester,
    academic_year,
    internal_marks = 0,
    max_internal_marks = 40,
    external_marks = 0,
    max_external_marks = 60,
  } = payload;

  if (requestingUser.role === 'faculty') {
    await ensureFacultyAssigned(requestingUser.id, course_id);
  }

  const { data: existing } = await supabase
    .from('academic_records')
    .select('id')
    .eq('student_id', student_id)
    .eq('course_id', course_id)
    .eq('semester', Number(semester))
    .eq('academic_year', academic_year.trim())
    .maybeSingle();

  if (existing) {
    const err = new Error('Academic record already exists for this student, course, semester, and year.');
    err.statusCode = 409;
    throw err;
  }

  const totals = calculateAcademicTotals({
    internal_marks,
    max_internal_marks,
    external_marks,
    max_external_marks,
  });

  const { data, error } = await supabase
    .from('academic_records')
    .insert([
      {
        student_id,
        course_id,
        semester: Number(semester),
        academic_year: academic_year.trim(),
        internal_marks: Number(internal_marks),
        max_internal_marks: Number(max_internal_marks),
        external_marks: Number(external_marks),
        max_external_marks: Number(max_external_marks),
        ...totals,
        updated_by: requestingUser.id,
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

const listAcademicRecords = async (requestingUser, filters = {}) => {
  let query = supabase
    .from('academic_records')
    .select('*, students(id, prn, first_name, last_name), courses(id, course_code, course_name, credits)')
    .order('semester', { ascending: true });

  if (filters.semester) query = query.eq('semester', Number(filters.semester));
  if (filters.academic_year) query = query.eq('academic_year', filters.academic_year.trim());
  if (filters.course_id) query = query.eq('course_id', filters.course_id);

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

const getAcademicRecordById = async (recordId, requestingUser) => {
  const { data: record, error } = await supabase
    .from('academic_records')
    .select('*, students(id, prn, first_name, last_name, profile_id), courses(id, course_code, course_name)')
    .eq('id', recordId)
    .single();

  if (error || !record) {
    const err = new Error('Academic record not found.');
    err.statusCode = 404;
    throw err;
  }

  if (requestingUser.role === 'student' && record.students?.profile_id !== requestingUser.id) {
    const err = new Error('Forbidden: You can only view your own academic records.');
    err.statusCode = 403;
    throw err;
  }

  if (requestingUser.role === 'faculty') {
    await ensureFacultyAssigned(requestingUser.id, record.course_id);
  }

  return record;
};

const getAcademicRecordsByStudent = async (studentId, requestingUser, filters = {}) => {
  if (requestingUser.role === 'student') {
    const { data: student } = await supabase
      .from('students')
      .select('id, profile_id')
      .eq('id', studentId)
      .single();

    if (!student || student.profile_id !== requestingUser.id) {
      const err = new Error('Forbidden: You can only view your own academic history.');
      err.statusCode = 403;
      throw err;
    }
  }

  let query = supabase
    .from('academic_records')
    .select('*, courses(id, course_code, course_name, credits)')
    .eq('student_id', studentId)
    .order('semester', { ascending: true });

  if (filters.semester) query = query.eq('semester', Number(filters.semester));

  const { data, error } = await query;
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }
  return data || [];
};

const updateAcademicRecord = async (recordId, payload, requestingUser) => {
  const { data: existing, error: findErr } = await supabase
    .from('academic_records')
    .select('*')
    .eq('id', recordId)
    .single();

  if (findErr || !existing) {
    const err = new Error('Academic record not found.');
    err.statusCode = 404;
    throw err;
  }

  if (requestingUser.role === 'faculty') {
    await ensureFacultyAssigned(requestingUser.id, existing.course_id);
  }

  const internal_marks =
    payload.internal_marks !== undefined ? Number(payload.internal_marks) : existing.internal_marks;
  const max_internal_marks =
    payload.max_internal_marks !== undefined
      ? Number(payload.max_internal_marks)
      : existing.max_internal_marks;
  const external_marks =
    payload.external_marks !== undefined ? Number(payload.external_marks) : existing.external_marks;
  const max_external_marks =
    payload.max_external_marks !== undefined
      ? Number(payload.max_external_marks)
      : existing.max_external_marks;

  if (internal_marks > max_internal_marks || external_marks > max_external_marks) {
    const err = new Error('Marks cannot exceed maximum marks.');
    err.statusCode = 400;
    throw err;
  }

  const totals = calculateAcademicTotals({
    internal_marks,
    max_internal_marks,
    external_marks,
    max_external_marks,
  });

  const { data, error } = await supabase
    .from('academic_records')
    .update({
      internal_marks,
      max_internal_marks,
      external_marks,
      max_external_marks,
      ...totals,
      updated_by: requestingUser.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', recordId)
    .select()
    .single();

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }

  return data;
};

module.exports = {
  createAcademicRecord,
  listAcademicRecords,
  getAcademicRecordById,
  getAcademicRecordsByStudent,
  updateAcademicRecord,
};
