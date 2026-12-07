const { supabase } = require('../config/supabase');

/**
 * Restricts route access to specific user roles (e.g., 'admin', 'faculty', 'student').
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const error = new Error('Forbidden: You do not have permission to access this resource.');
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};

/**
 * Ensures a student can only access their own record.
 * Admins are allowed to access any student record.
 */
const verifyStudentOwnership = (paramName = 'studentId') => {
  return (req, res, next) => {
    const targetStudentId = req.params[paramName];

    if (!req.user) {
      const error = new Error('Unauthorized.');
      error.statusCode = 401;
      return next(error);
    }

    if (req.user.role === 'admin') {
      return next();
    }

    if (req.user.role === 'student' && req.user.id === targetStudentId) {
      return next();
    }

    const error = new Error('Forbidden: You can only access your own student record.');
    error.statusCode = 403;
    return next(error);
  };
};

/**
 * Ensures a faculty member is assigned to the requested course.
 * Admins are allowed to access any course.
 */
const verifyFacultyCourseAssignment = (paramName = 'courseId') => {
  return async (req, res, next) => {
    try {
      const courseId = req.params[paramName];

      if (!req.user) {
        const error = new Error('Unauthorized.');
        error.statusCode = 401;
        return next(error);
      }

      if (req.user.role === 'admin') {
        return next();
      }

      if (req.user.role !== 'faculty') {
        const error = new Error('Forbidden: Faculty access required.');
        error.statusCode = 403;
        return next(error);
      }

      const { data: facultyRecord, error: facultyError } = await supabase
        .from('faculty')
        .select('assigned_courses')
        .eq('id', req.user.id)
        .single();

      if (facultyError || !facultyRecord) {
        const error = new Error('Faculty record not found.');
        error.statusCode = 403;
        return next(error);
      }

      const assignedCourses = facultyRecord.assigned_courses || [];
      if (!assignedCourses.includes(courseId)) {
        const error = new Error('Forbidden: You are not assigned to this course.');
        error.statusCode = 403;
        return next(error);
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

module.exports = {
  authorizeRoles,
  verifyStudentOwnership,
  verifyFacultyCourseAssignment,
};
