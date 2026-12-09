const { supabase } = require('../config/supabase');

const getAdminDashboard = async () => {
  const [
    { count: totalStudents },
    { count: totalFaculty },
    { count: totalCourses },
    { count: totalEnrolments },
    { data: studentsByDept },
    { data: academicRecords },
  ] = await Promise.all([
    supabase.from('students').select('*', { count: 'exact', head: true }),
    supabase.from('faculty').select('*', { count: 'exact', head: true }),
    supabase.from('courses').select('*', { count: 'exact', head: true }),
    supabase.from('course_enrolments').select('*', { count: 'exact', head: true }),
    supabase.from('students').select('department'),
    supabase.from('academic_records').select('percentage, grade'),
  ]);

  const departmentCounts = (studentsByDept || []).reduce((acc, row) => {
    const dept = row.department || 'Unassigned';
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});

  const records = academicRecords || [];
  const averagePercentage =
    records.length > 0
      ? Number(
          (records.reduce((sum, r) => sum + Number(r.percentage || 0), 0) / records.length).toFixed(2)
        )
      : 0;

  const gradeDistribution = records.reduce((acc, r) => {
    acc[r.grade] = (acc[r.grade] || 0) + 1;
    return acc;
  }, {});

  return {
    totals: {
      students: totalStudents || 0,
      faculty: totalFaculty || 0,
      courses: totalCourses || 0,
      enrolments: totalEnrolments || 0,
    },
    departmentWiseStudents: departmentCounts,
    academicPerformance: {
      totalRecords: records.length,
      averagePercentage,
      gradeDistribution,
    },
  };
};

const getFacultyDashboard = async (facultyId) => {
  const { data: assignments, error: assignErr } = await supabase
    .from('faculty_courses')
    .select('course_id, courses(id, course_code, course_name, department, semester)')
    .eq('faculty_id', facultyId);

  if (assignErr) {
    const err = new Error(assignErr.message);
    err.statusCode = 500;
    throw err;
  }

  const courseIds = (assignments || []).map((a) => a.course_id);
  if (courseIds.length === 0) {
    return {
      assignedCourseCount: 0,
      assignedStudentCount: 0,
      courseWiseStudents: [],
      marksEntryStatus: { totalEnrolled: 0, marksEntered: 0, pending: 0 },
      coursePerformanceSummary: [],
    };
  }

  const [{ data: enrolments }, { data: records }] = await Promise.all([
    supabase
      .from('course_enrolments')
      .select('course_id, student_id, students(id, prn, first_name, last_name)')
      .in('course_id', courseIds)
      .eq('status', 'enrolled'),
    supabase
      .from('academic_records')
      .select('course_id, student_id, percentage, grade')
      .in('course_id', courseIds),
  ]);

  const uniqueStudents = new Set((enrolments || []).map((e) => e.student_id));
  const courseWiseStudents = (assignments || []).map((a) => ({
    course: a.courses,
    students: (enrolments || [])
      .filter((e) => e.course_id === a.course_id)
      .map((e) => e.students),
  }));

  const coursePerformanceSummary = (assignments || []).map((a) => {
    const courseRecords = (records || []).filter((r) => r.course_id === a.course_id);
    const avg =
      courseRecords.length > 0
        ? Number(
            (
              courseRecords.reduce((sum, r) => sum + Number(r.percentage || 0), 0) /
              courseRecords.length
            ).toFixed(2)
          )
        : 0;
    return {
      course_id: a.course_id,
      course_code: a.courses?.course_code,
      recordsCount: courseRecords.length,
      averagePercentage: avg,
    };
  });

  const totalEnrolled = (enrolments || []).length;
  const marksEntered = (records || []).length;

  return {
    assignedCourseCount: courseIds.length,
    assignedStudentCount: uniqueStudents.size,
    courseWiseStudents,
    marksEntryStatus: {
      totalEnrolled,
      marksEntered,
      pending: Math.max(0, totalEnrolled - marksEntered),
    },
    coursePerformanceSummary,
  };
};

const getStudentDashboard = async (profileId) => {
  const { data: student, error: studentErr } = await supabase
    .from('students')
    .select('id, prn, first_name, middle_name, last_name, email, department, semester, admission_year, status')
    .eq('profile_id', profileId)
    .maybeSingle();

  if (studentErr || !student) {
    const err = new Error('Student profile not found.');
    err.statusCode = 404;
    throw err;
  }

  const [{ data: enrolments }, { data: records }] = await Promise.all([
    supabase
      .from('course_enrolments')
      .select('id, semester, academic_year, status, courses(id, course_code, course_name, credits)')
      .eq('student_id', student.id),
    supabase
      .from('academic_records')
      .select('id, course_id, semester, academic_year, internal_marks, external_marks, total_marks, percentage, grade, courses(course_code, course_name)')
      .eq('student_id', student.id)
      .order('semester', { ascending: true }),
  ]);

  const semesterWisePerformance = (records || []).reduce((acc, r) => {
    const sem = `Semester ${r.semester}`;
    if (!acc[sem]) {
      acc[sem] = { count: 0, totalPercentage: 0, averagePercentage: 0 };
    }
    acc[sem].count += 1;
    acc[sem].totalPercentage += Number(r.percentage || 0);
    acc[sem].averagePercentage = Number((acc[sem].totalPercentage / acc[sem].count).toFixed(2));
    return acc;
  }, {});

  return {
    profileSummary: student,
    enrolledCourseCount: (enrolments || []).length,
    courses: enrolments || [],
    academicResults: records || [],
    semesterWisePerformance,
  };
};

module.exports = {
  getAdminDashboard,
  getFacultyDashboard,
  getStudentDashboard,
};
