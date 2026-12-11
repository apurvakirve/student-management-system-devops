const { supabase } = require('../config/supabase');

const applyRecordVisibility = async (query, requestingUser) => {
  if (requestingUser.role === 'faculty') {
    const { data: assignments } = await supabase
      .from('faculty_courses')
      .select('course_id')
      .eq('faculty_id', requestingUser.id);
    const courseIds = (assignments || []).map((assignment) => assignment.course_id);
    return {
      query: courseIds.length > 0 ? query.in('course_id', courseIds) : query,
      hasRecords: courseIds.length > 0,
    };
  }

  if (requestingUser.role === 'student') {
    const { data: student } = await supabase
      .from('students')
      .select('id')
      .eq('profile_id', requestingUser.id)
      .maybeSingle();
    return {
      query: student ? query.eq('student_id', student.id) : query,
      hasRecords: Boolean(student),
    };
  }

  return { query, hasRecords: true };
};

module.exports = { applyRecordVisibility };
