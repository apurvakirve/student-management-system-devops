const { supabase } = require('../config/supabase');

const assignFacultyToCourse = async ({ faculty_id, course_id }) => {
  const { data: existing } = await supabase
    .from('faculty_courses')
    .select('id')
    .eq('faculty_id', faculty_id)
    .eq('course_id', course_id)
    .maybeSingle();

  if (existing) {
    const err = new Error('This faculty member is already assigned to the course.');
    err.statusCode = 409;
    throw err;
  }

  const { data, error } = await supabase
    .from('faculty_courses')
    .insert([{ faculty_id, course_id }])
    .select()
    .single();

  if (error) {
    const err = new Error(error.message);
    err.statusCode = 400;
    throw err;
  }

  return data;
};

const listFacultyCourses = async (requestingUser) => {
  let query = supabase
    .from('faculty_courses')
    .select('id, faculty_id, course_id, assigned_at, courses(id, course_code, course_name, department, semester, credits, status)')
    .order('assigned_at', { ascending: false });

  if (requestingUser.role === 'faculty') {
    query = query.eq('faculty_id', requestingUser.id);
  }

  const { data, error } = await query;
  if (error) {
    const err = new Error(error.message);
    err.statusCode = 500;
    throw err;
  }

  return data || [];
};

const removeFacultyAssignment = async (assignmentId) => {
  const { data, error } = await supabase
    .from('faculty_courses')
    .delete()
    .eq('id', assignmentId)
    .select()
    .single();

  if (error || !data) {
    const err = new Error('Faculty course assignment not found.');
    err.statusCode = 404;
    throw err;
  }

  return data;
};

module.exports = {
  assignFacultyToCourse,
  listFacultyCourses,
  removeFacultyAssignment,
};
